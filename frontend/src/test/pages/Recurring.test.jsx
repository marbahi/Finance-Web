import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import Recurring from '../../pages/Recurring'

const mockCreate = vi.fn()
const mockUpdate = vi.fn()
const mockDelete = vi.fn()
const mockToggle = vi.fn()

vi.mock('../../data/DummyContext', () => ({
  useDummy: () => ({
    loading: false,
    recurring: [
      {
        id: 1,
        name: 'Listrik',
        type: 'expense',
        amount: 300000,
        category: 'Listrik',
        wallet: 'Tunai',
        frequency: 'monthly',
        nextDate: '2026-08-01',
        status: 'active',
        note: 'PLN',
      },
      {
        id: 2,
        name: 'Gym',
        type: 'expense',
        amount: 150000,
        category: 'Olahraga',
        wallet: 'Tunai',
        frequency: 'monthly',
        nextDate: '2026-08-10',
        status: 'paused',
        note: '',
      },
    ],
    categories: [
      { id: 1, name: 'Listrik', type: 'expense', color: '#f59e0b', subcategories: [] },
      { id: 2, name: 'Olahraga', type: 'expense', color: '#8b5cf6', subcategories: [] },
    ],
    wallets: [
      { id: 1, name: 'Tunai', type: 'cash', balance: 500000, color: '#2563eb' },
    ],
    createRecurring: mockCreate,
    updateRecurring: mockUpdate,
    deleteRecurring: mockDelete,
    toggleRecurring: mockToggle,
  }),
}))

describe('Recurring', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockCreate.mockResolvedValue({})
    mockUpdate.mockResolvedValue({})
    mockDelete.mockResolvedValue({})
    mockToggle.mockResolvedValue({})
  })

  it('menampilkan daftar transaksi berulang', () => {
    render(<MemoryRouter><Recurring /></MemoryRouter>)
    expect(screen.getByText('Listrik')).toBeInTheDocument()
    expect(screen.getByText('Gym')).toBeInTheDocument()
  })

  it('menampilkan filter status dan menyaring daftar', () => {
    render(<MemoryRouter><Recurring /></MemoryRouter>)
    const aktifTab = screen.getByRole('tab', { name: /Aktif/i })
    expect(aktifTab).toBeInTheDocument()

    fireEvent.click(aktifTab)
    expect(screen.getByText('Listrik')).toBeInTheDocument()
    expect(screen.queryByText('Gym')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: /Dijeda/i }))
    expect(screen.queryByText('Listrik')).not.toBeInTheDocument()
    expect(screen.getByText('Gym')).toBeInTheDocument()
  })

  it('menampilkan ringkasan arus bersih bulanan', () => {
    render(<MemoryRouter><Recurring /></MemoryRouter>)
    expect(screen.getByText('Arus Bersih Rutin / Bln')).toBeInTheDocument()
    expect(screen.getAllByText('Pemasukan Rutin').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Pengeluaran Rutin').length).toBeGreaterThan(0)
    expect(screen.getAllByText('-Rp 300.000').length).toBeGreaterThan(0)
  })

  it('mengubah status aktif/dijeda saat tombol jeda diklik', async () => {
    render(<MemoryRouter><Recurring /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'Jeda Listrik' }))
    await waitFor(() => {
      expect(mockToggle).toHaveBeenCalledWith(1)
    })
  })

  it('membuka sheet tambah dan menyimpan transaksi berulang baru', async () => {
    render(<MemoryRouter><Recurring /></MemoryRouter>)
    fireEvent.click(screen.getAllByRole('button', { name: 'Tambah Berulang' })[0])

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Nama'), { target: { value: 'Netflix' } })
    fireEvent.change(screen.getByLabelText('Jumlah (Rp)'), { target: { value: '159000' } })
    fireEvent.change(screen.getByLabelText('Frekuensi'), { target: { value: 'monthly' } })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Berulang' }))

    await waitFor(() => {
      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Netflix',
          type: 'expense',
          amount: 159000,
          frequency: 'monthly',
          status: 'active',
        })
      )
    })
  })

  it('mengedit dan menghapus transaksi berulang', async () => {
    render(<MemoryRouter><Recurring /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'Edit Listrik' }))
    fireEvent.change(screen.getByLabelText('Jumlah (Rp)'), { target: { value: '350000' } })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Perubahan' }))

    await waitFor(() => {
      expect(mockUpdate).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ name: 'Listrik', amount: 350000 })
      )
    })

    fireEvent.click(screen.getByRole('button', { name: 'Hapus Gym' }))
    expect(screen.getByText('Hapus Transaksi Berulang?')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Hapus' }))

    await waitFor(() => {
      expect(mockDelete).toHaveBeenCalledWith(2)
    })
  })
})
