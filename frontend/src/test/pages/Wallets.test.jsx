import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import Wallets from '../../pages/Wallets'

const mocks = vi.hoisted(() => ({
  createWallet: vi.fn(),
  updateWallet: vi.fn(),
  deleteWallet: vi.fn(),
  createTransaction: vi.fn(),
}))

let mockWallets = []
let mockTransactions = []

const defaultWallets = [
  { id: 1, name: 'Tunai', type: 'cash', balance: 500000, initial: 100000, color: '#2563eb', icon: 'Wallet', active: true, exclude: false },
  { id: 2, name: 'Kartu Kredit', type: 'credit', balance: -2000000, initial: 0, color: '#dc2626', icon: 'CreditCard', active: true, exclude: false, limit: 5000000, dueDate: '2026-08-15', statementDate: '2026-08-10' },
  { id: 3, name: 'Tabungan', type: 'bank', balance: 10000000, initial: 5000000, color: '#2563eb', icon: 'Bank', active: true, exclude: false },
]

const defaultTransactions = [
  { id: 10, date: '2026-08-01', note: 'Makan Siang', type: 'expense', amount: 45000, category: 'Makanan', wallet: 'Tunai' },
  { id: 11, date: '2026-08-02', note: 'Gaji Bulanan', type: 'income', amount: 7500000, category: 'Gaji', wallet: 'Tabungan' },
]

vi.mock('../../data/DummyContext', () => ({
  useDummy: () => ({
    loading: false,
    wallets: mockWallets,
    transactions: mockTransactions,
    createWallet: mocks.createWallet,
    updateWallet: mocks.updateWallet,
    deleteWallet: mocks.deleteWallet,
    createTransaction: mocks.createTransaction,
  }),
}))

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    user: { username: 'Budi Santoso' },
    isLoggedIn: true,
  }),
}))

function renderWallets(openMobileMenu = vi.fn()) {
  function Wrapper() {
    return <Outlet context={{ openMobileMenu }} />
  }
  return render(
    <MemoryRouter initialEntries={['/wallets']}>
      <Routes>
        <Route element={<Wrapper />}>
          <Route path="wallets" element={<Wallets />} />
        </Route>
      </Routes>
    </MemoryRouter>
  )
}

describe('Wallets', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockWallets = defaultWallets
    mockTransactions = defaultTransactions
    mocks.createWallet.mockResolvedValue({ id: 99 })
    mocks.updateWallet.mockResolvedValue({ id: 1 })
    mocks.deleteWallet.mockResolvedValue({})
    mocks.createTransaction.mockResolvedValue({ id: 100 })
  })

  it('menampilkan summary cards', () => {
    render(<MemoryRouter><Wallets /></MemoryRouter>)
    expect(screen.getAllByText(/Total saldo bersih/i).length).toBeGreaterThan(0)
    expect(screen.getAllByText('Total Aset').length).toBeGreaterThan(0)
    expect(screen.getByText('Total Hutang Kartu Kredit')).toBeInTheDocument()
  })

  it('tidak menampilkan saldo awal dan bar progres', () => {
    render(<MemoryRouter><Wallets /></MemoryRouter>)
    expect(screen.queryByText('Dari saldo awal')).not.toBeInTheDocument()
    expect(screen.queryByText('Saldo Awal')).not.toBeInTheDocument()
  })

  it('menampilkan daftar dompet', () => {
    render(<MemoryRouter><Wallets /></MemoryRouter>)
    expect(screen.getByText('Tabungan')).toBeInTheDocument()
  })

  it('menampilkan detail kartu kredit', () => {
    render(<MemoryRouter><Wallets /></MemoryRouter>)
    expect(screen.getByText('Jatuh Tempo')).toBeInTheDocument()
    expect(screen.getByText('Tanggal Tagihan')).toBeInTheDocument()
    expect(screen.getByText('Sisa Limit')).toBeInTheDocument()
  })

  it('menampilkan mutasi transaksi dompet terpilih dan berganti saat dompet diklik', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><Wallets /></MemoryRouter>)

    expect(screen.getByText('Transaksi — Tunai')).toBeInTheDocument()
    expect(screen.getByText(/Makan Siang/)).toBeInTheDocument()

    await user.click(screen.getByText('Tabungan'))
    expect(screen.getByText('Transaksi — Tabungan')).toBeInTheDocument()
    expect(screen.getByText(/Gaji Bulanan/)).toBeInTheDocument()
  })

  it('menambah dompet baru termasuk toggle kecualikan dari ringkasan', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><Wallets /></MemoryRouter>)

    await user.click(screen.getAllByRole('button', { name: 'Tambah dompet' })[0])
    const dialog = screen.getByRole('dialog')

    await user.type(within(dialog).getByLabelText('Nama Dompet'), 'GoPay')
    await user.click(within(dialog).getByRole('button', { name: 'E-Wallet' }))
    await user.type(within(dialog).getByLabelText('Saldo Saat Ini'), '500000')
    await user.click(within(dialog).getByRole('switch', { name: /Kecualikan dari ringkasan/i }))
    await user.click(within(dialog).getByRole('button', { name: 'Simpan Dompet' }))

    expect(mocks.createWallet).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'GoPay',
        type: 'ewallet',
        balance: 500000,
        exclude: true,
      })
    )
  })

  it('mengedit dan menghapus dompet yang ada', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><Wallets /></MemoryRouter>)

    await user.click(screen.getByRole('button', { name: 'Edit Tunai' }))
    const editDialog = screen.getByRole('dialog')
    const nameInput = within(editDialog).getByLabelText('Nama Dompet')
    await user.clear(nameInput)
    await user.type(nameInput, 'Kas Harian')
    await user.click(within(editDialog).getByRole('button', { name: 'Simpan Dompet' }))

    expect(mocks.updateWallet).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ name: 'Kas Harian', type: 'cash' })
    )

    await user.click(screen.getByRole('button', { name: 'Hapus Tunai' }))
    const deleteDialog = screen.getByRole('dialog')
    await user.click(within(deleteDialog).getByRole('button', { name: 'Hapus' }))

    expect(mocks.deleteWallet).toHaveBeenCalledWith(1)
  })

  it('membuka menu mobile saat tombol menu ditekan dan melakukan transfer antar dompet', async () => {
    const user = userEvent.setup()
    const openMobileMenu = vi.fn()
    renderWallets(openMobileMenu)

    await user.click(screen.getByRole('button', { name: 'Buka menu' }))
    expect(openMobileMenu).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: /Transfer antar dompet/i }))
    const transferDialog = screen.getByRole('dialog')
    await user.selectOptions(within(transferDialog).getByLabelText('Dari dompet'), 'Tabungan')
    await user.selectOptions(within(transferDialog).getByLabelText('Ke dompet'), 'Tunai')
    await user.type(within(transferDialog).getByLabelText('Nominal (Rp)'), '250000')
    await user.click(within(transferDialog).getByRole('button', { name: 'Kirim transfer' }))

    expect(mocks.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'transfer',
        wallet: 'Tabungan',
        transferWallet: 'Tunai',
        amount: 250000,
      })
    )
  })
})
