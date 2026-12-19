import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import Templates from '../../pages/Templates'

const mocks = vi.hoisted(() => ({
  createTransaction: vi.fn(),
  createTemplate: vi.fn(),
  updateTemplate: vi.fn(),
  deleteTemplate: vi.fn(),
}))

vi.mock('../../data/DummyContext', () => ({
  useDummy: () => ({
    loading: false,
    templates: [
      { id: 1, name: 'Bayar Listrik', type: 'expense', amount: 300000, category: 'Listrik', subcategory: '', wallet: 'Tunai', memo: 'Bulanan' },
      { id: 2, name: 'Gaji Bulanan', type: 'income', amount: 5000000, category: 'Gaji', subcategory: '', wallet: 'Tunai', memo: '' },
    ],
    categories: [
      { id: 1, name: 'Listrik', type: 'expense', color: '#f59e0b', subcategories: [] },
      { id: 2, name: 'Gaji', type: 'income', color: '#059669', subcategories: [] },
    ],
    wallets: [
      { id: 1, name: 'Tunai', type: 'cash', balance: 500000, color: '#2563eb' },
    ],
    createTemplate: mocks.createTemplate,
    updateTemplate: mocks.updateTemplate,
    deleteTemplate: mocks.deleteTemplate,
    createTransaction: mocks.createTransaction,
  }),
}))

describe('Templates', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('menampilkan daftar template', () => {
    render(<MemoryRouter><Templates /></MemoryRouter>)
    expect(screen.getByText('Bayar Listrik')).toBeInTheDocument()
    expect(screen.getByText('Gaji Bulanan')).toBeInTheDocument()
  })

  it('menampilkan tombol gunakan template', () => {
    render(<MemoryRouter><Templates /></MemoryRouter>)
    const buttons = screen.getAllByText('Gunakan Template')
    expect(buttons.length).toBeGreaterThanOrEqual(1)
  })

  it('tombol gunakan template membuat transaksi dari template', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><Templates /></MemoryRouter>)

    const buttons = screen.getAllByRole('button', { name: 'Gunakan Template' })
    await user.click(buttons[0])

    expect(mocks.createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'expense',
        note: 'Bayar Listrik',
        memo: 'Bulanan',
        category: 'Listrik',
        amount: 300000,
        wallet: 'Tunai',
      }),
    )
  })

  it('memfilter template berdasarkan tipe dan kata kunci pencarian', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><Templates /></MemoryRouter>)

    await user.click(screen.getByRole('tab', { name: 'Pemasukan (1)' }))
    expect(screen.queryByText('Bayar Listrik')).not.toBeInTheDocument()
    expect(screen.getByText('Gaji Bulanan')).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'Semua (2)' }))
    expect(screen.getByText('Bayar Listrik')).toBeInTheDocument()

    await user.type(screen.getByPlaceholderText('Cari template atau kategori...'), 'Listrik')
    expect(screen.getByText('Bayar Listrik')).toBeInTheDocument()
    expect(screen.queryByText('Gaji Bulanan')).not.toBeInTheDocument()
  })

  it('dapat menambah, mengedit, dan menghapus template', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><Templates /></MemoryRouter>)

    // Tambah
    const addButtons = screen.getAllByRole('button', { name: /Tambah Template/i })
    await user.click(addButtons[0])
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Nama Template'), 'Makan Siang')
    await user.type(screen.getByLabelText('Jumlah (Rp)'), '45000')
    await user.type(screen.getByLabelText('Memo (opsional)'), 'Kantin kantor')
    await user.click(screen.getByRole('button', { name: 'Simpan Template' }))

    expect(mocks.createTemplate).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Makan Siang',
        type: 'expense',
        amount: 45000,
        category: 'Listrik',
        wallet: 'Tunai',
        memo: 'Kantin kantor',
      }),
    )

    // Edit
    await user.click(screen.getByRole('button', { name: 'Edit Bayar Listrik' }))
    const nameInput = screen.getByLabelText('Nama Template')
    await user.clear(nameInput)
    await user.type(nameInput, 'Token Listrik')
    await user.click(screen.getByRole('button', { name: 'Simpan Template' }))

    expect(mocks.updateTemplate).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        name: 'Token Listrik',
        type: 'expense',
        amount: 300000,
      }),
    )

    // Hapus
    await user.click(screen.getByRole('button', { name: 'Hapus Bayar Listrik' }))
    expect(screen.getByText('Hapus Template?')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Hapus' }))

    expect(mocks.deleteTemplate).toHaveBeenCalledWith(1)
  })
})
