import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import Settings from '../../pages/Settings'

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
}

vi.mock('../../data/DummyContext', () => ({
  useDummy: () => mockDummyData,
}))

describe('Settings', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.URL.createObjectURL = vi.fn(() => 'blob:mock')
    window.URL.revokeObjectURL = vi.fn()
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

  it('tombol Ekspor Data mengunduh CSV dan menampilkan status berhasil', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><Settings /></MemoryRouter>)

    await user.click(screen.getByRole('button', { name: /ekspor data/i }))
    expect(window.URL.createObjectURL).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('status')).toHaveTextContent(/berhasil diunduh/i)
  })
})
