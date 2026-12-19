import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import Settings from '../../pages/Settings'

const mocks = vi.hoisted(() => ({
  deleteTransaction: vi.fn(),
  deleteWallet: vi.fn(),
  deleteCategory: vi.fn(),
  deleteBudget: vi.fn(),
  deleteDebt: vi.fn(),
  deleteGoal: vi.fn(),
  deleteRecurring: vi.fn(),
  deleteTemplate: vi.fn(),
  logout: vi.fn(),
}))

const mockDummyData = {
  loading: false,
  transactions: [
    { id: 1, date: '2026-07-15', type: 'expense', amount: 25000, category: 'Makanan', subcategory: '', wallet: 'Tunai', transferWallet: '', note: 'Bakso', memo: '' },
  ],
  wallets: [
    { id: 1, name: 'Tunai', type: 'cash', balance: 500000, initial: 0, active: true, limit: 0, dueDate: '', statementDate: '' },
  ],
  categories: [],
  budgets: [],
  debts: [],
  goals: [],
  recurring: [],
  templates: [],
  deleteTransaction: mocks.deleteTransaction,
  deleteWallet: mocks.deleteWallet,
  deleteCategory: mocks.deleteCategory,
  deleteBudget: mocks.deleteBudget,
  deleteDebt: mocks.deleteDebt,
  deleteGoal: mocks.deleteGoal,
  deleteRecurring: mocks.deleteRecurring,
  deleteTemplate: mocks.deleteTemplate,
}

vi.mock('../../data/DummyContext', () => ({
  useDummy: () => mockDummyData,
}))

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    user: { username: 'Budi Santoso' },
    isLoggedIn: true,
    logout: mocks.logout,
  }),
}))

function renderSettings(openMobileMenu = vi.fn()) {
  function Wrapper() {
    return <Outlet context={{ openMobileMenu }} />
  }
  return render(
    <MemoryRouter initialEntries={['/settings']}>
      <Routes>
        <Route element={<Wrapper />}>
          <Route path="settings" element={<Settings />} />
          <Route path="login" element={<div>Halaman Login</div>} />
        </Route>
      </Routes>
    </MemoryRouter>
  )
}

describe('Settings', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    window.URL.createObjectURL = vi.fn(() => 'blob:mock')
    window.URL.revokeObjectURL = vi.fn()
    mocks.deleteTransaction.mockResolvedValue({})
    mocks.deleteWallet.mockResolvedValue({})
  })

  it('menampilkan section pengaturan', () => {
    render(<MemoryRouter><Settings /></MemoryRouter>)
    expect(screen.getByText('Preferensi')).toBeInTheDocument()
    expect(screen.getByText('Profil')).toBeInTheDocument()
    expect(screen.getByText('Notifikasi')).toBeInTheDocument()
    expect(screen.getByText('Kelola Data')).toBeInTheDocument()
    expect(screen.getByText('Tentang')).toBeInTheDocument()
  })

  it('menampilkan form umum', () => {
    render(<MemoryRouter><Settings /></MemoryRouter>)
    expect(screen.getByText('Mata Uang')).toBeInTheDocument()
    expect(screen.getByText('Bahasa')).toBeInTheDocument()
    expect(screen.getByText('Awal Minggu')).toBeInTheDocument()
  })

  it('tombol Ekspor Semua Data mengunduh CSV dan menampilkan status berhasil', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><Settings /></MemoryRouter>)

    await user.click(screen.getByRole('button', { name: /ekspor semua data/i }))
    expect(window.URL.createObjectURL).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('status')).toHaveTextContent(/berhasil diunduh/i)
  })

  it('menampilkan data profil dari AuthContext dan dapat menyimpan perubahan', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><Settings /></MemoryRouter>)

    const nameInput = screen.getByLabelText('Nama Lengkap')
    expect(nameInput).toHaveValue('Budi Santoso')

    await user.clear(nameInput)
    await user.type(nameInput, 'Siti Aminah')
    await user.click(screen.getByRole('button', { name: 'Simpan Perubahan' }))

    expect(screen.getByRole('status')).toHaveTextContent(/tersimpan/i)
    expect(screen.getAllByText('Siti Aminah').length).toBeGreaterThanOrEqual(1)
  })

  it('membuka menu mobile dan sheet Edit Profil pada mobile', async () => {
    const user = userEvent.setup()
    const openMobileMenu = vi.fn()
    renderSettings(openMobileMenu)

    await user.click(screen.getByRole('button', { name: 'Buka menu' }))
    expect(openMobileMenu).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: 'Edit' }))
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText('Edit Profil')).toBeInTheDocument()

    const mobileNameInput = within(dialog).getByLabelText('Nama Lengkap')
    await user.clear(mobileNameInput)
    await user.type(mobileNameInput, 'Rina Wijaya')
    await user.click(within(dialog).getByRole('button', { name: 'Simpan Perubahan' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getAllByText('Rina Wijaya').length).toBeGreaterThanOrEqual(1)
  })

  it('mengubah preferensi dan toggle notifikasi transaksi berulang', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><Settings /></MemoryRouter>)

    await user.selectOptions(screen.getByLabelText('Mata Uang'), 'USD')
    expect(screen.getByLabelText('Mata Uang')).toHaveValue('USD')

    const toggle = screen.getByRole('switch', { name: 'Pengingat Transaksi Berulang' })
    expect(toggle).toHaveAttribute('aria-checked', 'true')
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-checked', 'false')
  })

  it('membuka sheet konfirmasi hapus semua data dan menghapus setelah ketik HAPUS', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><Settings /></MemoryRouter>)

    await user.click(screen.getByRole('button', { name: /hapus semua data/i }))
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText('Hapus Semua Data?')).toBeInTheDocument()
    expect(within(dialog).getByText(/1 transaksi · 1 dompet · 0 catatan hutang · 0 target/i)).toBeInTheDocument()

    const confirmBtn = within(dialog).getByRole('button', { name: 'Hapus Permanen' })
    expect(confirmBtn).toBeDisabled()

    await user.type(within(dialog).getByLabelText(/ketik "hapus"/i), 'HAPUS')
    expect(confirmBtn).toBeEnabled()

    await user.click(confirmBtn)
    expect(mocks.deleteTransaction).toHaveBeenCalledWith(1)
    expect(mocks.deleteWallet).toHaveBeenCalledWith(1)
    expect(screen.getByRole('status')).toHaveTextContent(/berhasil dihapus/i)
  })

  it('tombol Keluar memanggil logout dan mengarahkan ke login', async () => {
    const user = userEvent.setup()
    renderSettings()

    await user.click(screen.getByRole('button', { name: 'Keluar' }))
    expect(mocks.logout).toHaveBeenCalledTimes(1)
    expect(screen.getByText('Halaman Login')).toBeInTheDocument()
  })
})
