import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import Transactions from '../../pages/Transactions'

const mocks = vi.hoisted(() => ({
  createTransaction: vi.fn(),
  updateTransaction: vi.fn(),
  deleteTransaction: vi.fn(),
}))

let mockTransactions = []

const defaultTransactions = [
  { id: 1, date: '2026-07-15', note: 'Bakso', memo: '', type: 'expense', amount: 25000, category: 'Makanan', subcategory: '', wallet: 'Tunai', transferWallet: '' },
  { id: 2, date: '2026-07-14', note: 'Gaji Bulanan', memo: '', type: 'income', amount: 5000000, category: 'Gaji', subcategory: '', wallet: 'Tunai', transferWallet: '' },
  { id: 3, date: '2026-07-13', note: 'Pindah ke BCA', memo: '', type: 'transfer', amount: 100000, category: '', subcategory: '', wallet: 'Tunai', transferWallet: 'BCA' },
]

vi.mock('../../data/DummyContext', () => ({
  useDummy: () => ({
    loading: false,
    transactions: mockTransactions,
    categories: [
      { id: 1, name: 'Makanan', type: 'expense', color: '#dc2626', subcategories: ['Makan Siang'] },
      { id: 2, name: 'Hiburan', type: 'expense', color: '#2563eb', subcategories: ['Streaming', 'Film'] },
      { id: 3, name: 'Gaji', type: 'income', color: '#059669', subcategories: [] },
    ],
    wallets: [
      { id: 1, name: 'Tunai', type: 'cash', balance: 500000, color: '#2563eb' },
      { id: 2, name: 'BCA', type: 'bank', balance: 1000000, color: '#059669' },
    ],
    createTransaction: mocks.createTransaction,
    updateTransaction: mocks.updateTransaction,
    deleteTransaction: mocks.deleteTransaction,
  }),
}))

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    user: { username: 'Budi Santoso' },
    isLoggedIn: true,
  }),
}))

function renderTransactions(openMobileMenu = vi.fn()) {
  function Wrapper() {
    return <Outlet context={{ openMobileMenu }} />
  }
  return render(
    <MemoryRouter initialEntries={['/transactions']}>
      <Routes>
        <Route element={<Wrapper />}>
          <Route path="transactions" element={<Transactions />} />
        </Route>
      </Routes>
    </MemoryRouter>
  )
}

describe('Transactions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockTransactions = defaultTransactions
  })

  it('menampilkan daftar transaksi', () => {
    render(<MemoryRouter><Transactions /></MemoryRouter>)
    expect(screen.getByText('Bakso')).toBeInTheDocument()
    expect(screen.getByText('Gaji Bulanan')).toBeInTheDocument()
  })

  it('menampilkan total transaksi', () => {
    render(<MemoryRouter><Transactions /></MemoryRouter>)
    expect(screen.getByText(/3 total transaksi/)).toBeInTheDocument()
  })

  it('menampilkan label Transfer untuk transfer tanpa kategori', () => {
    render(<MemoryRouter><Transactions /></MemoryRouter>)
    const table = screen.getByRole('table')
    expect(within(table).getByText('Transfer')).toBeInTheDocument()
  })

  it('transfer tersimpan tanpa kategori (tidak ada error pilih kategori)', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><Transactions /></MemoryRouter>)

    await user.click(screen.getByRole('button', { name: /tambah transaksi/i }))
    await user.click(screen.getByRole('button', { name: /transfer/i }))

    // Field kategori disembunyikan saat tipe transfer
    expect(screen.queryByDisplayValue('Makanan')).not.toBeInTheDocument()

    await user.type(screen.getByPlaceholderText('0'), '50000')
    await user.click(screen.getByRole('button', { name: 'Simpan' }))

    expect(mocks.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'transfer', category: '', amount: 50000 }),
    )
  })

  it('subkategori yang muncul pada modal input hanya sesuai dengan kategori yang dipilih', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><Transactions /></MemoryRouter>)

    await user.click(screen.getByRole('button', { name: /tambah transaksi/i }))

    // Default category adalah Makanan
    expect(screen.getByRole('option', { name: 'Makan Siang' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'Streaming' })).not.toBeInTheDocument()

    // Ubah kategori ke Hiburan
    const categorySelect = screen.getByDisplayValue('Makanan')
    await user.selectOptions(categorySelect, 'Hiburan')

    // Sekarang Streaming harus ada, Makan Siang tidak boleh ada
    expect(screen.getByRole('option', { name: 'Streaming' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'Makan Siang' })).not.toBeInTheDocument()
  })

  it('menghitung ringkasan arus bersih, pemasukan, pengeluaran, dan transfer dari data live', () => {
    renderTransactions()
    expect(screen.getByText(/Arus bersih · 3 transaksi/)).toBeInTheDocument()
    expect(screen.getAllByText('+Rp 4.975.000').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('Total Pemasukan')).toBeInTheDocument()
    expect(screen.getByText('Total Pengeluaran')).toBeInTheDocument()
    expect(screen.getByText('Total Transfer')).toBeInTheDocument()
  })

  it('memfilter transaksi berdasarkan pencarian dan tab tipe serta memicu openMobileMenu', async () => {
    const user = userEvent.setup()
    const openMobileMenu = vi.fn()
    renderTransactions(openMobileMenu)

    await user.click(screen.getByRole('button', { name: 'Buka menu navigasi' }))
    expect(openMobileMenu).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('tab', { name: 'Pengeluaran' }))
    expect(screen.getByText('Bakso')).toBeInTheDocument()
    expect(screen.queryByText('Gaji Bulanan')).not.toBeInTheDocument()

    const typeTablist = screen.getByRole('tablist', { name: 'Filter tipe transaksi' })
    await user.click(within(typeTablist).getByRole('tab', { name: 'Semua' }))
    const searchInput = screen.getByPlaceholderText('Cari catatan, kategori...')
    await user.type(searchInput, 'Gaji')
    expect(screen.getByText('Gaji Bulanan')).toBeInTheDocument()
    expect(screen.queryByText('Bakso')).not.toBeInTheDocument()
  })

  it('dapat mengedit dan menghapus transaksi melalui ModalSheet', async () => {
    const user = userEvent.setup()
    renderTransactions()

    await user.click(screen.getByRole('button', { name: 'Edit Bakso' }))
    expect(screen.getByText('Edit Transaksi')).toBeInTheDocument()
    const noteInput = screen.getByLabelText('Catatan')
    await user.clear(noteInput)
    await user.type(noteInput, 'Bakso Urat')
    await user.click(screen.getByRole('button', { name: 'Simpan' }))

    expect(mocks.updateTransaction).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ note: 'Bakso Urat', amount: 25000 })
    )

    await user.click(screen.getByRole('button', { name: 'Hapus Bakso' }))
    expect(screen.getByText('Hapus Transaksi?')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Hapus' }))
    expect(mocks.deleteTransaction).toHaveBeenCalledWith(1)
  })

  it('menampilkan empty state yang aman saat transaksi kosong', () => {
    mockTransactions = []
    renderTransactions()
    expect(screen.getByText('Tidak ada transaksi')).toBeInTheDocument()
    expect(screen.getByText('Menampilkan 0 transaksi')).toBeInTheDocument()
  })
})
