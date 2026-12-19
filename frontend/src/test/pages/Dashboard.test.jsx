import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import Dashboard from '../../pages/Dashboard'

const mockCreateTransaction = vi.fn()
const mockAddDebtPayment = vi.fn()

const now = new Date()
const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

const defaultMockData = {
  loading: false,
  transactions: [
    {
      id: 1,
      date: `${currentMonthPrefix}-10`,
      note: 'Gaji Bulanan',
      type: 'income',
      amount: 11000000,
      category: 'Gaji',
      wallet: 'BCA',
    },
    {
      id: 2,
      date: `${currentMonthPrefix}-12`,
      note: 'Belanja Bulanan',
      type: 'expense',
      amount: 1350000,
      category: 'Makanan',
      wallet: 'BCA',
    },
  ],
  wallets: [
    { id: 1, name: 'BCA', type: 'bank', balance: 12500000, color: '#3568E8', active: true, exclude: false },
    { id: 2, name: 'Mandiri', type: 'bank', balance: 5400000, color: '#E8A422', active: true, exclude: false },
    { id: 3, name: 'Kartu Kredit', type: 'credit', balance: -1050000, color: '#F14E23', active: true, exclude: false, limit: 10000000 },
  ],
  categories: [
    { id: 1, name: 'Makanan', type: 'expense', subcategories: ['Makan Siang'] },
    { id: 2, name: 'Gaji', type: 'income', subcategories: ['Gaji Pokok'] },
  ],
  budgets: [
    { id: 1, category: 'Makanan', amount: 1500000, month: now.getMonth(), year: now.getFullYear() },
  ],
  debts: [
    {
      id: 1,
      name: 'Cicilan Bank Mandiri',
      type: 'debt',
      person: 'Mandiri',
      amount: 5000000,
      paid: 1000000,
      dueDate: `${currentMonthPrefix}-25`,
      status: 'active',
    },
    {
      id: 2,
      name: 'Piutang Siska Dewi',
      type: 'receivable',
      person: 'Siska Dewi',
      amount: 800000,
      paid: 0,
      dueDate: `${currentMonthPrefix}-28`,
      status: 'active',
    },
  ],
  goals: [{ id: 1, name: 'Dana Darurat', target: 10000000, current: 5000000 }],
  recurring: [
    {
      id: 1,
      name: 'Listrik PLN',
      type: 'expense',
      amount: 350000,
      category: 'Tagihan',
      wallet: 'BCA',
      nextDate: `${currentMonthPrefix}-20`,
      status: 'active',
    },
  ],
  createTransaction: mockCreateTransaction,
  addDebtPayment: mockAddDebtPayment,
}

let mockDummyState = defaultMockData

vi.mock('../../data/DummyContext', () => ({
  useDummy: () => mockDummyState,
}))

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    user: { username: 'Budi Santoso' },
    isLoggedIn: true,
  }),
}))

function renderDashboard(openMobileMenu = vi.fn()) {
  function Wrapper() {
    return <Outlet context={{ openMobileMenu }} />
  }
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route element={<Wrapper />}>
          <Route index element={<Dashboard />} />
          <Route path="budgets" element={<div>Halaman Anggaran</div>} />
          <Route path="transactions" element={<div>Halaman Transaksi</div>} />
          <Route path="wallets" element={<div>Halaman Dompet</div>} />
        </Route>
      </Routes>
    </MemoryRouter>
  )
}

describe('Dashboard', () => {
  beforeEach(() => {
    mockDummyState = defaultMockData
    mockCreateTransaction.mockReset()
    mockCreateTransaction.mockResolvedValue({ id: 99 })
    mockAddDebtPayment.mockReset()
    mockAddDebtPayment.mockResolvedValue({})
  })

  it('menampilkan sapaan pengguna dan ringkasan saldo bersih dari data live', () => {
    renderDashboard()

    expect(screen.getAllByText(/Budi/).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText(/Total saldo bersih · 3 dompet/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Rp 16.850.000').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText(/Sisa hutang aktif/i)).toBeInTheDocument()
  })

  it('menampilkan kartu Bento desktop: Perlu perhatian, Arus kas, Tagihan, Anggaran, Dompet, dan Transaksi', () => {
    renderDashboard()

    expect(screen.getByText('Perlu perhatian')).toBeInTheDocument()
    expect(screen.getAllByText('Cicilan Bank Mandiri').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText(/Anggaran Makanan 90%/i)).toBeInTheDocument()
    expect(screen.getByText('Piutang Siska Dewi')).toBeInTheDocument()

    expect(screen.getByText('Arus kas')).toBeInTheDocument()
    expect(screen.getByText('Tagihan & cicilan terdekat')).toBeInTheDocument()
    expect(screen.getByText('Listrik PLN')).toBeInTheDocument()
    expect(screen.getByText('Dompet aktif')).toBeInTheDocument()
    expect(screen.getByText('Transaksi terakhir')).toBeInTheDocument()
  })

  it('mengubah rentang grafik arus kas saat tab 3B / 6B / 12B diklik', () => {
    renderDashboard()

    expect(screen.getByText('Bulanan · 6 bulan terakhir')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: '3B' }))
    expect(screen.getByText('Bulanan · 3 bulan terakhir')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: '12B' }))
    expect(screen.getByText('Bulanan · 12 bulan terakhir')).toBeInTheDocument()
  })

  it('dapat mencatat transaksi cepat melalui ModalSheet', async () => {
    renderDashboard()

    const addButtons = screen.getAllByRole('button', { name: /Catat transaksi/i })
    fireEvent.click(addButtons[0])

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    const amountInput = screen.getByPlaceholderText('Contoh: 50000')
    fireEvent.change(amountInput, { target: { value: '75000' } })
    fireEvent.change(screen.getByPlaceholderText('Misal: Makan siang'), {
      target: { value: 'Kopi Pagi' },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Simpan transaksi' }))

    await waitFor(() => {
      expect(mockCreateTransaction).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'expense',
          amount: 75000,
          note: 'Kopi Pagi',
          wallet: 'BCA',
        })
      )
    })
  })

  it('dapat melakukan transfer antar dompet melalui ModalSheet', async () => {
    renderDashboard()

    const transferButtons = screen.getAllByRole('button', { name: /Transfer/i })
    fireEvent.click(transferButtons[0])

    expect(screen.getByText('Transfer Antar Dompet')).toBeInTheDocument()
    fireEvent.change(screen.getByPlaceholderText('500000'), { target: { value: '250000' } })
    fireEvent.click(screen.getByRole('button', { name: 'Kirim transfer' }))

    await waitFor(() => {
      expect(mockCreateTransaction).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'transfer',
          amount: 250000,
          wallet: 'BCA',
          transferWallet: 'Mandiri',
        })
      )
    })
  })

  it('membuka quick search dengan tombol pencarian dan Ctrl+K serta memicu openMobileMenu', async () => {
    const openMobileMenu = vi.fn()
    renderDashboard(openMobileMenu)

    fireEvent.click(screen.getByRole('button', { name: 'Buka menu navigasi' }))
    expect(openMobileMenu).toHaveBeenCalledTimes(1)

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    expect(screen.getByText('Pencarian Cepat')).toBeInTheDocument()
    const input = screen.getByLabelText('Kata kunci pencarian')
    fireEvent.change(input, { target: { value: 'Mandiri' } })
    expect(screen.getAllByText(/Mandiri/).length).toBeGreaterThanOrEqual(1)

    fireEvent.keyDown(window, { key: 'Escape' })
    await waitFor(() => {
      expect(screen.queryByText('Pencarian Cepat')).not.toBeInTheDocument()
    })
  })

  it('menampilkan empty state dengan baik ketika data kosong', () => {
    mockDummyState = {
      loading: false,
      transactions: [],
      wallets: [],
      categories: [],
      budgets: [],
      debts: [],
      goals: [],
      recurring: [],
      createTransaction: mockCreateTransaction,
      addDebtPayment: mockAddDebtPayment,
    }

    renderDashboard()
    expect(screen.getAllByText(/Total saldo bersih · 0 dompet/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('Semua terkendali')).toBeInTheDocument()
    expect(screen.getByText('Belum ada tagihan terjadwal')).toBeInTheDocument()
  })
})
