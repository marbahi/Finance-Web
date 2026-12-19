import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import Reports from '../../pages/Reports'

vi.mock('../../data/DummyContext', () => ({
  useDummy: () => ({
    transactions: [
      { id: 1, date: '2026-07-15', note: 'Bakso', type: 'expense', amount: 25000, category: 'Makanan', wallet: 'Tunai' },
      { id: 2, date: '2026-07-14', note: 'Gaji', type: 'income', amount: 5000000, category: 'Gaji', wallet: 'Tunai' },
      { id: 3, date: '2026-07-13', note: 'Pindah ke BCA', type: 'transfer', amount: 100000, category: '', wallet: 'Tunai', transferWallet: 'BCA' },
    ],
    wallets: [
      { id: 1, name: 'Tunai', type: 'cash', balance: 500000, initial: 0, color: '#2563eb' },
      { id: 2, name: 'BCA', type: 'bank', balance: 1000000, initial: 0, color: '#059669' },
    ],
  }),
}))

describe('Reports', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.URL.createObjectURL = vi.fn(() => 'blob:mock')
    window.URL.revokeObjectURL = vi.fn()
  })

  it('menampilkan tab navigasi', () => {
    render(<MemoryRouter><Reports /></MemoryRouter>)
    expect(screen.getByRole('tab', { name: 'Ringkasan' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Pemasukan' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Pengeluaran' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Kekayaan' })).toBeInTheDocument()
  })

  it('menampilkan summary cards di tab Ringkasan', () => {
    render(<MemoryRouter><Reports /></MemoryRouter>)
    expect(screen.getByText('Total Pemasukan')).toBeInTheDocument()
    expect(screen.getByText('Total Pengeluaran')).toBeInTheDocument()
    expect(screen.getByText('Total Transfer')).toBeInTheDocument()
    expect(screen.getByText('Selisih Bersih')).toBeInTheDocument()
  })

  it('menampilkan preset periode dan navigasi tahun', () => {
    render(<MemoryRouter><Reports /></MemoryRouter>)
    expect(screen.getByText('Bulan Ini')).toBeInTheDocument()
    expect(screen.getByText('3 Bulan')).toBeInTheDocument()
    expect(screen.getByText('6 Bulan')).toBeInTheDocument()
    expect(screen.getByText('Tahun Ini')).toBeInTheDocument()
  })

  it('preset non-tahun menyembunyikan navigasi tahun', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><Reports /></MemoryRouter>)
    expect(screen.getByText(String(new Date().getFullYear()))).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Bulan Ini' }))
    expect(screen.queryByText(String(new Date().getFullYear()))).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Tahun Ini' }))
    expect(screen.getByText(String(new Date().getFullYear()))).toBeInTheDocument()
  })

  it('tombol ekspor mengunduh CSV tab aktif', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><Reports /></MemoryRouter>)

    await user.click(screen.getByRole('button', { name: /ekspor/i }))
    expect(window.URL.createObjectURL).toHaveBeenCalled()
  })

  it('dapat berpindah tab Pemasukan, Pengeluaran, dan Kekayaan', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><Reports /></MemoryRouter>)

    await user.click(screen.getByRole('tab', { name: 'Pemasukan' }))
    expect(screen.getByText('Sumber Pemasukan')).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'Pengeluaran' }))
    expect(screen.getByText('Pengeluaran per Kategori')).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'Kekayaan' }))
    expect(screen.getByText('Saldo Dompet')).toBeInTheDocument()
    expect(screen.getByText('Total Aset')).toBeInTheDocument()
  })

  it('membuka menu mobile dan sheet ekspor laporan CSV', async () => {
    const user = userEvent.setup()
    const openMobileMenu = vi.fn()

    function Wrapper() {
      return <Outlet context={{ openMobileMenu }} />
    }

    render(
      <MemoryRouter initialEntries={['/reports']}>
        <Routes>
          <Route element={<Wrapper />}>
            <Route path="reports" element={<Reports />} />
          </Route>
        </Routes>
      </MemoryRouter>
    )

    await user.click(screen.getByRole('button', { name: 'Buka menu' }))
    expect(openMobileMenu).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: 'Unduh laporan CSV' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('Ekspor Laporan CSV')).toBeInTheDocument()

    await user.click(screen.getByRole('radio', { name: /Pengeluaran per Kategori/i }))
    await user.selectOptions(screen.getByLabelText('Periode ekspor'), 'last6')
    await user.click(screen.getByRole('button', { name: 'Unduh CSV' }))

    expect(window.URL.createObjectURL).toHaveBeenCalled()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
