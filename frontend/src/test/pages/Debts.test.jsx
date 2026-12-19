import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import Debts from '../../pages/Debts'
import { debtsApi } from '../../services/api'

const mockCreateDebt = vi.fn()
const mockUpdateDebt = vi.fn()
const mockDeleteDebt = vi.fn()
const mockAddDebtPayment = vi.fn()

vi.mock('../../services/api', () => ({
  debtsApi: {
    payments: vi.fn().mockResolvedValue([
      { id: 101, amount: 500000, date: '2026-10-01', note: 'Cicilan pertama' },
    ]),
  },
}))

vi.mock('../../data/DummyContext', () => ({
  useDummy: () => ({
    loading: false,
    debts: [
      { id: 1, name: 'Pinjaman Bank', type: 'debt', person: 'Bank ABC', amount: 10000000, paid: 2000000, dueDate: '2026-12-31', status: 'active', color: '#dc2626' },
      { id: 2, name: 'Piutang Budi', type: 'receivable', person: 'Budi', amount: 2000000, paid: 0, dueDate: '2026-08-15', status: 'active', color: '#059669' },
      { id: 3, name: 'Piutang Andi', type: 'receivable', person: 'Andi', amount: 1500000, paid: 1500000, dueDate: '2026-05-20', status: 'paid', color: '#059669' },
    ],
    wallets: [
      { id: 1, name: 'Tunai', type: 'cash', balance: 5000000, color: '#2563eb' },
    ],
    createDebt: mockCreateDebt,
    updateDebt: mockUpdateDebt,
    deleteDebt: mockDeleteDebt,
    addDebtPayment: mockAddDebtPayment,
  }),
}))

describe('Debts', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockCreateDebt.mockResolvedValue({})
    mockUpdateDebt.mockResolvedValue({})
    mockDeleteDebt.mockResolvedValue({})
    mockAddDebtPayment.mockResolvedValue({})
  })

  it('menampilkan summary cards', () => {
    render(<MemoryRouter><Debts /></MemoryRouter>)
    expect(screen.getByText('Sisa Hutang Aktif')).toBeInTheDocument()
    expect(screen.getByText('Sisa Piutang Aktif')).toBeInTheDocument()
    expect(screen.getByText('Posisi bersih pinjaman')).toBeInTheDocument()
  })

  it('menampilkan daftar hutang/piutang', () => {
    render(<MemoryRouter><Debts /></MemoryRouter>)
    expect(screen.getByText('Pinjaman Bank')).toBeInTheDocument()
    expect(screen.getByText('Piutang Budi')).toBeInTheDocument()
    expect(screen.getByText('Piutang Andi')).toBeInTheDocument()
  })

  it('memfilter catatan berdasarkan status Semua, Aktif, dan Lunas', () => {
    render(<MemoryRouter><Debts /></MemoryRouter>)

    fireEvent.click(screen.getByRole('tab', { name: /Lunas/i }))
    expect(screen.queryByText('Pinjaman Bank')).not.toBeInTheDocument()
    expect(screen.getByText('Piutang Andi')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: /Aktif/i }))
    expect(screen.getByText('Pinjaman Bank')).toBeInTheDocument()
    expect(screen.queryByText('Piutang Andi')).not.toBeInTheDocument()
  })

  it('membuka sheet tambah catatan dan memanggil createDebt', async () => {
    render(<MemoryRouter><Debts /></MemoryRouter>)

    fireEvent.click(screen.getAllByRole('button', { name: 'Tambah catatan' })[0])
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Nama Catatan'), { target: { value: 'Cicilan Laptop' } })
    fireEvent.change(screen.getByLabelText('Nama Orang / Institusi'), { target: { value: 'Tokopedia' } })
    fireEvent.change(screen.getByLabelText('Jumlah Total'), { target: { value: '6000000' } })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Catatan' }))

    await waitFor(() => {
      expect(mockCreateDebt).toHaveBeenCalledWith(expect.objectContaining({
        name: 'Cicilan Laptop',
        person: 'Tokopedia',
        type: 'debt',
        amount: 6000000,
      }))
    })
  })

  it('membuka sheet edit catatan dan memanggil updateDebt', async () => {
    render(<MemoryRouter><Debts /></MemoryRouter>)

    fireEvent.click(screen.getByRole('button', { name: 'Edit Pinjaman Bank' }))
    expect(screen.getByText('Edit Hutang / Piutang')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Nama Catatan'), { target: { value: 'Pinjaman Bank Mandiri' } })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Catatan' }))

    await waitFor(() => {
      expect(mockUpdateDebt).toHaveBeenCalledWith(1, expect.objectContaining({
        name: 'Pinjaman Bank Mandiri',
      }))
    })
  })

  it('membuka sheet bayar hutang dan memanggil addDebtPayment', async () => {
    render(<MemoryRouter><Debts /></MemoryRouter>)

    fireEvent.click(screen.getByRole('button', { name: 'Bayar' }))
    expect(screen.getByText('Bayar Hutang')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Jumlah Pembayaran (Rp)'), { target: { value: '1000000' } })
    fireEvent.click(screen.getByRole('button', { name: 'Konfirmasi Bayar' }))

    await waitFor(() => {
      expect(mockAddDebtPayment).toHaveBeenCalledWith(1, 'Tunai', 1000000, expect.any(String), '')
    })
  })

  it('menghapus catatan setelah konfirmasi', async () => {
    render(<MemoryRouter><Debts /></MemoryRouter>)

    fireEvent.click(screen.getByRole('button', { name: 'Hapus Pinjaman Bank' }))
    expect(screen.getByText('Hapus Data?')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Hapus' }))

    await waitFor(() => {
      expect(mockDeleteDebt).toHaveBeenCalledWith(1)
    })
  })

  it('menampilkan riwayat pembayaran saat dibuka', async () => {
    render(<MemoryRouter><Debts /></MemoryRouter>)

    fireEvent.click(screen.getByRole('button', { name: 'Riwayat Pinjaman Bank' }))

    await waitFor(() => {
      expect(debtsApi.payments).toHaveBeenCalledWith(1)
      expect(screen.getByText('Cicilan pertama')).toBeInTheDocument()
    })
  })
})
