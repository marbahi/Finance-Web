import { useState, useMemo } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  Plus,
  PencilSimple,
  Trash,
  CaretDown,
  CaretRight,
  MagnifyingGlass,
  List,
  X,
} from '@phosphor-icons/react'
import { useDummy } from '../data/DummyContext'
import { useAuth } from '../context/AuthContext'
import ModalSheet from '../components/ui/ModalSheet'
import { Button } from '../components/ui/StatusPill'
import SegmentedControl from '../components/ui/SegmentedControl'

const EMPTY_LIST = []

const COLOR_SWATCHES = [
  '#dc2626',
  '#ea580c',
  '#db2777',
  '#2563eb',
  '#059669',
  '#0891b2',
  '#7c3aed',
  '#4f46e5',
]

function getInitials(name) {
  const cleaned = String(name || '').trim()
  if (!cleaned) return 'PG'
  const parts = cleaned.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase()
  }
  return cleaned.slice(0, 2).toUpperCase()
}

function getPreviewNames(list, limit = 3) {
  if (!list.length) return 'Belum ada data'
  const names = list.slice(0, limit).map((c) => c.name)
  return list.length > limit ? `${names.join(', ')}, dll.` : names.join(', ')
}

function parseSubcategories(raw) {
  const seen = new Set()
  const result = []
  for (const part of String(raw || '').split(',')) {
    const trimmed = part.trim()
    if (!trimmed) continue
    const key = trimmed.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    result.push(trimmed)
  }
  return result
}

export default function Categories() {
  const dummy = useDummy() || {}
  const loading = Boolean(dummy.loading)
  const categories = dummy.categories ?? EMPTY_LIST
  const { createCategory, updateCategory, deleteCategory } = dummy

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
  const [filterType, setFilterType] = useState('all')
  const [expanded, setExpanded] = useState({})
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const [form, setForm] = useState({
    name: '',
    type: 'expense',
    color: '#dc2626',
    subcategories: '',
  })

  const displayName = auth?.user?.username || 'Pengguna'
  const initials = getInitials(displayName)

  const summary = useMemo(() => {
    const incomeList = categories.filter((c) => c.type === 'income')
    const expenseList = categories.filter((c) => c.type === 'expense')
    const incomeSubCount = incomeList.reduce(
      (sum, c) => sum + (Array.isArray(c.subcategories) ? c.subcategories.length : 0),
      0
    )
    const expenseSubCount = expenseList.reduce(
      (sum, c) => sum + (Array.isArray(c.subcategories) ? c.subcategories.length : 0),
      0
    )

    return {
      totalCount: categories.length,
      incomeCount: incomeList.length,
      expenseCount: expenseList.length,
      totalSubCount: incomeSubCount + expenseSubCount,
      incomeSubCount,
      expenseSubCount,
      incomePreview: getPreviewNames(incomeList, 3),
      expensePreview: getPreviewNames(expenseList, 2),
    }
  }, [categories])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return categories.filter((c) => {
      if (filterType !== 'all' && c.type !== filterType) return false
      if (!query) return true
      const nameMatch = String(c.name || '').toLowerCase().includes(query)
      const subMatch = (c.subcategories || []).some((s) =>
        String(s).toLowerCase().includes(query)
      )
      return nameMatch || subMatch
    })
  }, [categories, filterType, search])

  const filterOptions = useMemo(
    () => [
      { value: 'all', label: `Semua (${summary.totalCount})` },
      { value: 'expense', label: `Pengeluaran (${summary.expenseCount})` },
      { value: 'income', label: `Pemasukan (${summary.incomeCount})` },
    ],
    [summary.totalCount, summary.expenseCount, summary.incomeCount]
  )

  const parsedFormSubcategories = useMemo(
    () => parseSubcategories(form.subcategories),
    [form.subcategories]
  )

  const availableSwatches = useMemo(() => {
    if (!form.color || COLOR_SWATCHES.includes(form.color)) {
      return COLOR_SWATCHES
    }
    return [form.color, ...COLOR_SWATCHES]
  }, [form.color])

  function openAdd() {
    setEditId(null)
    setFormError('')
    setForm({
      name: '',
      type: filterType === 'income' ? 'income' : 'expense',
      color: filterType === 'income' ? '#059669' : '#dc2626',
      subcategories: '',
    })
    setShowModal(true)
  }

  function openEdit(c) {
    setEditId(c.id)
    setFormError('')
    setForm({
      name: c.name || '',
      type: c.type || 'expense',
      color: c.color || '#dc2626',
      subcategories: (c.subcategories || []).join(', '),
    })
    setShowModal(true)
  }

  function removeFormSubcategory(subToRemove) {
    const remaining = parsedFormSubcategories.filter((s) => s !== subToRemove)
    setForm((prev) => ({ ...prev, subcategories: remaining.join(', ') }))
  }

  async function save(e) {
    if (e) e.preventDefault()
    if (!form.name.trim()) {
      setFormError('Nama kategori wajib diisi.')
      return
    }
    const data = {
      name: form.name.trim(),
      type: form.type,
      color: form.color,
      subcategories: parsedFormSubcategories,
    }
    setSaving(true)
    setFormError('')
    try {
      if (editId) {
        await updateCategory?.(editId, data)
      } else {
        await createCategory?.(data)
      }
      setShowModal(false)
    } catch (err) {
      setFormError(err?.message || 'Gagal menyimpan kategori.')
    } finally {
      setSaving(false)
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    setSaving(true)
    try {
      await deleteCategory?.(deleteTarget.id)
      setDeleteTarget(null)
    } catch (err) {
      setFormError(err?.message || 'Gagal menghapus kategori.')
    } finally {
      setSaving(false)
    }
  }

  function toggleExpand(id) {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }))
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
      {/* Mobile Header (28:796) */}
      <header className="flex md:hidden items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-[11px] bg-[#141513] flex items-center justify-center shrink-0">
            <span className="text-[12px] font-bold text-[#A7E344] leading-none">{initials}</span>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#8F9089] leading-tight">
              {summary.totalCount} KATEGORI
            </p>
            <h1 className="text-[18px] font-bold text-[#141513] tracking-[-0.015em] leading-tight">
              Kategori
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
            aria-label="Tambah kategori"
            className="w-9 h-9 rounded-full bg-[#F14E23] text-white shadow-[0_6px_16px_rgba(241,78,35,0.24)] flex items-center justify-center hover:bg-[#DC4118] transition-colors cursor-pointer"
          >
            <Plus size={16} weight="bold" />
          </button>
        </div>
      </header>

      {/* Desktop Header (28:591) */}
      <header className="hidden md:flex items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8F9089]">
            PENGELOMPOKAN
          </p>
          <h1 className="text-[27px] font-bold text-[#141513] tracking-[-0.02em] leading-tight mt-0.5">
            Kategori
          </h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="relative w-[240px]">
            <MagnifyingGlass
              size={14}
              className="absolute left-[13px] top-1/2 -translate-y-1/2 text-[#8F9089] pointer-events-none"
            />
            <input
              type="text"
              placeholder="Cari kategori..."
              aria-label="Cari kategori"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-[8px] text-[12.5px] text-[#141513] placeholder:text-[#8F9089] bg-white border border-[#E6E4DD] rounded-full focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
            />
          </div>
          <Button variant="primary" onClick={openAdd}>
            <Plus size={14} weight="bold" />
            <span>Tambah kategori</span>
          </Button>
        </div>
      </header>

      {/* Mobile Hero Summary Card (28:810) */}
      <section className="md:hidden bg-[#141513] rounded-[22px] px-[18px] py-4 flex flex-col gap-2.5 text-[#FAFAF7]">
        <p className="text-[11.5px] text-[#9B9D96]">
          Ringkasan kategori · {summary.totalSubCount} subkategori
        </p>
        <div className="text-[25px] font-bold tracking-[-0.02em] leading-tight text-[#FAFAF7]">
          {summary.totalCount} Kategori
        </div>
        <div className="grid grid-cols-2 gap-3 pt-0.5">
          <div className="min-w-0">
            <p className="text-[10.5px] text-[#9B9D96]">Pemasukan</p>
            <p className="text-[13.5px] font-bold text-[#A7E344] mt-0.5 truncate">
              {summary.incomeCount} Kategori
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-[10.5px] text-[#9B9D96]">Pengeluaran</p>
            <p className="text-[13.5px] font-bold text-[#FF7E5C] mt-0.5 truncate">
              {summary.expenseCount} Kategori
            </p>
          </div>
        </div>
      </section>

      {/* Desktop Summary Cards (28:603) */}
      <section className="hidden md:grid md:grid-cols-3 gap-4">
        <div className="bg-[#141513] rounded-[20px] px-5 py-[18px] flex flex-col gap-[5px] text-[#FAFAF7]">
          <span className="text-[12px] text-[#9B9D96]">Total kategori aktif</span>
          <div className="text-[26px] font-bold text-[#FAFAF7] tracking-[-0.02em] leading-tight">
            {summary.totalCount} Kategori
          </div>
          <p className="text-[11px] text-[#A7E344]">
            {summary.incomeCount} pemasukan · {summary.expenseCount} pengeluaran · {summary.totalSubCount} subkategori
          </p>
        </div>

        <div className="fm-card !rounded-[20px] px-5 py-[18px] flex flex-col gap-[5px]">
          <span className="text-[12px] text-[#8F9089]">Kategori Pengeluaran</span>
          <div className="text-[26px] font-bold text-[#F14E23] tracking-[-0.02em] leading-tight">
            {summary.expenseCount} Kategori
          </div>
          <p className="text-[11px] text-[#5F605A] truncate">
            {summary.expenseSubCount} subkategori · {summary.expensePreview}
          </p>
        </div>

        <div className="fm-card !rounded-[20px] px-5 py-[18px] flex flex-col gap-[5px]">
          <span className="text-[12px] text-[#8F9089]">Kategori Pemasukan</span>
          <div className="text-[26px] font-bold text-[#356000] tracking-[-0.02em] leading-tight">
            {summary.incomeCount} Kategori
          </div>
          <p className="text-[11px] text-[#5F605A] truncate">
            {summary.incomeSubCount} subkategori · {summary.incomePreview}
          </p>
        </div>
      </section>

      {/* Mobile Search Input (28:820) */}
      <div className="md:hidden relative">
        <MagnifyingGlass
          size={14}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8F9089] pointer-events-none"
        />
        <input
          type="text"
          placeholder="Cari kategori..."
          aria-label="Cari kategori mobile"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-8 pr-4 py-[9px] text-[12px] text-[#141513] placeholder:text-[#8F9089] bg-white border border-[#E6E4DD] rounded-full focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
        />
      </div>

      {/* Filter Bar (28:616 & 28:825) */}
      <div className="flex items-center justify-between gap-3">
        {/* Desktop Segmented Filter */}
        <div className="hidden md:block">
          <SegmentedControl
            options={filterOptions}
            value={filterType}
            onChange={setFilterType}
            size="sm"
            ariaLabel="Filter tipe kategori"
          />
        </div>

        {/* Mobile Separate Filter Pills */}
        <div
          role="tablist"
          aria-label="Filter tipe kategori mobile"
          className="flex md:hidden items-center gap-1.5 overflow-x-auto pb-0.5 w-full"
        >
          {filterOptions.map((opt) => {
            const active = filterType === opt.value
            return (
              <button
                key={opt.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilterType(opt.value)}
                className={`px-3 py-1.5 rounded-full text-[11.5px] whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                  active
                    ? 'bg-[#141513] text-[#FAFAF7] font-semibold'
                    : 'bg-white border border-[#E6E4DD] text-[#5F605A] font-medium hover:text-[#141513]'
                }`}
              >
                {opt.label}
              </button>
            )
          })}
        </div>

        <p className="hidden md:block text-[12px] text-[#8F9089] shrink-0">
          Klik panah untuk melihat subkategori
        </p>
      </div>

      {/* Category Grid / Stack */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 md:gap-4 items-start">
          {filtered.map((c) => {
            const isExpense = c.type === 'expense'
            const isExpanded = Boolean(expanded[c.id])
            const subcategories = Array.isArray(c.subcategories) ? c.subcategories : EMPTY_LIST
            const color = c.color || (isExpense ? '#dc2626' : '#059669')

            return (
              <article
                key={c.id}
                className={`bg-white rounded-[22px] shadow-[0_1px_2px_rgba(20,21,19,0.04),0_8px_24px_rgba(20,21,19,0.04)] overflow-hidden transition-colors ${
                  isExpanded
                    ? 'border-[1.5px] border-[#141513]'
                    : 'border border-[#E6E4DD]'
                }`}
              >
                <div className="p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-[38px] h-[38px] rounded-[11px] flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${color}18` }}
                    >
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: color }}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-[14px] font-bold text-[#141513] leading-snug truncate">
                        {c.name}
                      </h2>
                      <p
                        className={`text-[11.5px] font-semibold mt-0.5 leading-snug ${
                          isExpense ? 'text-[#F14E23]' : 'text-[#356000]'
                        }`}
                      >
                        {isExpense ? 'Pengeluaran' : 'Pemasukan'} · {subcategories.length} sub
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleExpand(c.id)}
                      aria-expanded={isExpanded}
                      aria-label={
                        isExpanded
                          ? `Tutup subkategori ${c.name}`
                          : `Lihat subkategori ${c.name}`
                      }
                      className="p-1.5 rounded-lg text-[#5F605A] hover:text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
                    >
                      {isExpanded ? (
                        <CaretDown size={14} weight="bold" />
                      ) : (
                        <CaretRight size={14} weight="bold" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(c)}
                      aria-label={`Edit ${c.name}`}
                      className="p-1.5 rounded-lg text-[#8F9089] hover:text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
                    >
                      <PencilSimple size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(c)}
                      aria-label={`Hapus ${c.name}`}
                      className="p-1.5 rounded-lg text-[#8F9089] hover:text-[#F14E23] hover:bg-[#FFF0EB] transition-colors cursor-pointer"
                    >
                      <Trash size={14} />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-[#F0EFE9] px-4 pt-3 pb-4 flex flex-col gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-[0.07em] text-[#8F9089]">
                      SUBKATEGORI
                    </span>
                    {subcategories.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {subcategories.map((sub, idx) => (
                          <span
                            key={`${c.id}-${sub}-${idx}`}
                            className="bg-[#F7F6F2] text-[#5F605A] text-[11.5px] font-medium px-2.5 py-[5px] rounded-full"
                          >
                            {sub}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11.5px] text-[#8F9089]">
                        Belum ada subkategori. Klik edit untuk menambahkan.
                      </p>
                    )}
                  </div>
                )}
              </article>
            )
          })}
        </div>
      ) : (
        <div className="fm-card px-5 py-10 text-center">
          <p className="text-sm font-semibold text-[#141513]">Tidak ada kategori ditemukan</p>
          <p className="text-xs text-[#8F9089] mt-1">
            {search.trim()
              ? 'Coba ubah kata kunci pencarian atau filter tipe kategori.'
              : 'Tambahkan kategori baru untuk mulai mengelompokkan transaksi.'}
          </p>
          {!search.trim() && (
            <div className="mt-4">
              <Button variant="primary" onClick={openAdd}>
                <Plus size={14} weight="bold" />
                <span>Tambah kategori</span>
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Category ModalSheet (28:954) */}
      <ModalSheet
        open={showModal}
        onClose={() => setShowModal(false)}
        title={editId ? 'Edit Kategori' : 'Tambah Kategori'}
        maxWidth="max-w-md"
      >
        <form onSubmit={save} className="space-y-3.5">
          {formError && (
            <div className="px-3.5 py-2.5 rounded-[12px] bg-[#FFF0EB] text-[#F14E23] text-xs font-medium">
              {formError}
            </div>
          )}

          <div>
            <label
              htmlFor="category-name"
              className="text-[11.5px] font-semibold text-[#5F605A] mb-1.5 block"
            >
              Nama Kategori
            </label>
            <input
              id="category-name"
              type="text"
              placeholder="Contoh: Makanan & Minuman"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full px-3 py-2.5 text-[13px] font-medium text-[#141513] placeholder:text-[#8F9089] bg-white border border-[#E6E4DD] rounded-[14px] focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
            />
          </div>

          <div>
            <span className="text-[11.5px] font-semibold text-[#5F605A] mb-1.5 block">
              Tipe Kategori
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, type: 'expense' }))}
                className={`py-2.5 px-3 text-[12.5px] rounded-[14px] border transition-colors cursor-pointer ${
                  form.type === 'expense'
                    ? 'bg-[#F14E23] border-[#F14E23] text-white font-bold'
                    : 'bg-white border-[#E6E4DD] text-[#5F605A] font-medium hover:border-[#D0CEC6]'
                }`}
              >
                Pengeluaran
              </button>
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, type: 'income' }))}
                className={`py-2.5 px-3 text-[12.5px] rounded-[14px] border transition-colors cursor-pointer ${
                  form.type === 'income'
                    ? 'bg-[#356000] border-[#356000] text-white font-bold'
                    : 'bg-white border-[#E6E4DD] text-[#5F605A] font-medium hover:border-[#D0CEC6]'
                }`}
              >
                Pemasukan
              </button>
            </div>
          </div>

          <div>
            <span className="text-[11.5px] font-semibold text-[#5F605A] mb-1.5 block">
              Warna Kategori
            </span>
            <div className="flex flex-wrap gap-2">
              {availableSwatches.map((swatch) => {
                const selected = form.color?.toLowerCase() === swatch.toLowerCase()
                return (
                  <button
                    key={swatch}
                    type="button"
                    aria-label={`Pilih warna ${swatch}`}
                    aria-pressed={selected}
                    onClick={() => setForm((f) => ({ ...f, color: swatch }))}
                    className={`w-[30px] h-[30px] rounded-[10px] transition-[border-color,box-shadow] cursor-pointer ${
                      selected
                        ? 'border-2 border-[#141513] ring-2 ring-offset-1 ring-[#141513]/25'
                        : 'border border-black/10 hover:border-[#141513]/45'
                    }`}
                    style={{ backgroundColor: swatch }}
                  />
                )
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="category-subcategories"
              className="text-[11.5px] font-semibold text-[#5F605A] mb-1.5 block"
            >
              Subkategori (pisahkan dengan koma)
            </label>
            <input
              id="category-subcategories"
              type="text"
              placeholder="Makan Siang, Makan Malam, Kopi"
              value={form.subcategories}
              onChange={(e) => setForm((f) => ({ ...f, subcategories: e.target.value }))}
              className="w-full px-3 py-2.5 text-[13px] font-medium text-[#141513] placeholder:text-[#8F9089] bg-white border border-[#E6E4DD] rounded-[14px] focus:outline-none focus:ring-2 focus:ring-[#141513]/15"
            />
            {parsedFormSubcategories.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {parsedFormSubcategories.map((sub) => (
                  <span
                    key={sub}
                    className="inline-flex items-center gap-1 bg-white border border-[#E6E4DD] text-[#5F605A] text-[11px] font-medium pl-2.5 pr-1.5 py-1 rounded-full"
                  >
                    <span>{sub}</span>
                    <button
                      type="button"
                      onClick={() => removeFormSubcategory(sub)}
                      aria-label={`Hapus subkategori ${sub}`}
                      className="text-[#8F9089] hover:text-[#F14E23] cursor-pointer"
                    >
                      <X size={11} weight="bold" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="flex-1 py-3 px-4 bg-white border border-[#E6E4DD] rounded-full text-[13px] font-semibold text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-3 px-4 fm-cta-vermilion rounded-full text-[13px] font-bold disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Menyimpan...' : 'Simpan Kategori'}
            </button>
          </div>
        </form>
      </ModalSheet>

      {/* Delete Confirmation ModalSheet */}
      <ModalSheet
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Hapus Kategori?"
        maxWidth="max-w-sm"
      >
        <p className="text-sm text-[#5F605A]">
          Kategori <span className="font-semibold text-[#141513]">{deleteTarget?.name}</span> akan
          dihapus. Data yang sudah dihapus tidak dapat dikembalikan.
        </p>
        <div className="flex gap-2.5 mt-5">
          <button
            type="button"
            onClick={() => setDeleteTarget(null)}
            className="flex-1 py-2.5 px-4 bg-white border border-[#E6E4DD] rounded-full text-[13px] font-semibold text-[#141513] hover:bg-[#F7F6F2] transition-colors cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={confirmDelete}
            disabled={saving}
            className="flex-1 py-2.5 px-4 fm-cta-vermilion rounded-full text-[13px] font-bold disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'Menghapus...' : 'Hapus'}
          </button>
        </div>
      </ModalSheet>
    </div>
  )
}
