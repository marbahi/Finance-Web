import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import Categories from '../../pages/Categories'

const mocks = vi.hoisted(() => ({
  createCategory: vi.fn(),
  updateCategory: vi.fn(),
  deleteCategory: vi.fn(),
}))

let mockCategories = []

const defaultCategories = [
  { id: 1, name: 'Makanan', type: 'expense', color: '#dc2626', subcategories: ['Makan Siang', 'Jajan'] },
  { id: 2, name: 'Gaji', type: 'income', color: '#059669', subcategories: [] },
]

vi.mock('../../data/DummyContext', () => ({
  useDummy: () => ({
    loading: false,
    categories: mockCategories,
    createCategory: mocks.createCategory,
    updateCategory: mocks.updateCategory,
    deleteCategory: mocks.deleteCategory,
  }),
}))

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    user: { username: 'Budi Santoso' },
    isLoggedIn: true,
  }),
}))

function renderCategories(openMobileMenu = vi.fn()) {
  function Wrapper() {
    return <Outlet context={{ openMobileMenu }} />
  }
  return render(
    <MemoryRouter initialEntries={['/categories']}>
      <Routes>
        <Route element={<Wrapper />}>
          <Route path="categories" element={<Categories />} />
        </Route>
      </Routes>
    </MemoryRouter>
  )
}

describe('Categories', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockCategories = defaultCategories
    mocks.createCategory.mockResolvedValue({ id: 99 })
    mocks.updateCategory.mockResolvedValue({ id: 1 })
    mocks.deleteCategory.mockResolvedValue({})
  })

  it('menampilkan header jumlah kategori', () => {
    render(<MemoryRouter><Categories /></MemoryRouter>)
    expect(screen.getByText(/pemasukan/)).toBeInTheDocument()
    expect(screen.getByText(/pengeluaran/)).toBeInTheDocument()
  })

  it('menampilkan daftar kategori', () => {
    render(<MemoryRouter><Categories /></MemoryRouter>)
    expect(screen.getByText('Makanan')).toBeInTheDocument()
    expect(screen.getByText('Gaji')).toBeInTheDocument()
  })

  it('memfilter kategori berdasarkan tipe dan pencarian', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><Categories /></MemoryRouter>)

    const desktopTabs = screen.getByRole('tablist', { name: 'Filter tipe kategori' })
    await user.click(within(desktopTabs).getByRole('tab', { name: /Pemasukan/i }))
    expect(screen.getByText('Gaji')).toBeInTheDocument()
    expect(screen.queryByText('Makanan')).not.toBeInTheDocument()

    await user.click(within(desktopTabs).getByRole('tab', { name: /Semua/i }))
    await user.type(screen.getByLabelText('Cari kategori'), 'Jajan')
    expect(screen.getByText('Makanan')).toBeInTheDocument()
    expect(screen.queryByText('Gaji')).not.toBeInTheDocument()
  })

  it('membuka dan menutup daftar subkategori pada kartu kategori', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><Categories /></MemoryRouter>)

    expect(screen.queryByText('Makan Siang')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Lihat subkategori Makanan' }))
    expect(screen.getByText('Makan Siang')).toBeInTheDocument()
    expect(screen.getByText('Jajan')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Tutup subkategori Makanan' }))
    expect(screen.queryByText('Makan Siang')).not.toBeInTheDocument()
  })

  it('menambah, mengedit, dan menghapus kategori serta memicu menu mobile', async () => {
    const user = userEvent.setup()
    const openMobileMenu = vi.fn()
    renderCategories(openMobileMenu)

    await user.click(screen.getByRole('button', { name: 'Buka menu' }))
    expect(openMobileMenu).toHaveBeenCalledTimes(1)

    await user.click(screen.getAllByRole('button', { name: 'Tambah kategori' })[0])
    const addDialog = screen.getByRole('dialog')
    await user.type(within(addDialog).getByLabelText('Nama Kategori'), 'Transportasi')
    await user.click(within(addDialog).getByRole('button', { name: 'Pilih warna #2563eb' }))
    await user.type(within(addDialog).getByLabelText(/Subkategori/i), 'Bensin, Parkir')
    await user.click(within(addDialog).getByRole('button', { name: 'Simpan Kategori' }))

    expect(mocks.createCategory).toHaveBeenCalledWith({
      name: 'Transportasi',
      type: 'expense',
      color: '#2563eb',
      subcategories: ['Bensin', 'Parkir'],
    })

    await user.click(screen.getByRole('button', { name: 'Edit Makanan' }))
    const editDialog = screen.getByRole('dialog')
    await user.click(within(editDialog).getByRole('button', { name: 'Hapus subkategori Jajan' }))
    await user.click(within(editDialog).getByRole('button', { name: 'Simpan Kategori' }))

    expect(mocks.updateCategory).toHaveBeenCalledWith(1, {
      name: 'Makanan',
      type: 'expense',
      color: '#dc2626',
      subcategories: ['Makan Siang'],
    })

    await user.click(screen.getByRole('button', { name: 'Hapus Gaji' }))
    const deleteDialog = screen.getByRole('dialog')
    await user.click(within(deleteDialog).getByRole('button', { name: 'Hapus' }))

    expect(mocks.deleteCategory).toHaveBeenCalledWith(2)
  })
})
