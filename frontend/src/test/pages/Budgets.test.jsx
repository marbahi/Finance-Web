import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import Budgets from '../../pages/Budgets'

const mocks = vi.hoisted(() => ({
  createBudget: vi.fn(),
  updateBudget: vi.fn(),
  deleteBudget: vi.fn(),
}))

const currentMonth = new Date().getMonth()
const currentYear = new Date().getFullYear()
const monthStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`

let mockBudgets = []
let mockTransactions = []

const defaultBudgets = [
  { id: 1, category: 'Makanan', amount: 500000, month: currentMonth, year: currentYear },
  { id: 2, category: 'Transportasi', amount: 300000, month: currentMonth, year: currentYear },
]

const defaultTransactions = [
  { id: 1, date: `${monthStr}-15`, note: 'Bakso', type: 'expense', amount: 25000, category: 'Makanan', wallet: 'Tunai' },
]

vi.mock('../../data/DummyContext', () => ({
  useDummy: () => ({
    loading: false,
    budgets: mockBudgets,
    transactions: mockTransactions,
    categories: [
      { id: 1, name: 'Makanan', type: 'expense', color: '#dc2626', subcategories: [] },
      { id: 2, name: 'Transportasi', type: 'expense', color: '#ea580c', subcategories: [] },
      { id: 3, name: 'Hiburan', type: 'expense', color: '#3568E8', subcategories: [] },
    ],
    createBudget: mocks.createBudget,
    updateBudget: mocks.updateBudget,
    deleteBudget: mocks.deleteBudget,
  }),
}))

function renderBudgets(openMobileMenu = vi.fn()) {
  function Wrapper() {
    return <Outlet context={{ openMobileMenu }} />
  }
  return render(
    <MemoryRouter initialEntries={['/budgets']}>
      <Routes>
        <Route element={<Wrapper />}>
          <Route path="budgets" element={<Budgets />} />
        </Route>
      </Routes>
    </MemoryRouter>
  )
}

describe('Budgets', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockBudgets = defaultBudgets
    mockTransactions = defaultTransactions
    mocks.createBudget.mockResolvedValue({ id: 99 })
    mocks.updateBudget.mockResolvedValue({ id: 1 })
    mocks.deleteBudget.mockResolvedValue({})
  })

  it('menampilkan daftar anggaran', () => {
    render(<MemoryRouter><Budgets /></MemoryRouter>)
    expect(screen.getByText('Makanan')).toBeInTheDocument()
    expect(screen.getByText('Transportasi')).toBeInTheDocument()
  })

  it('menampilkan summary anggaran', () => {
    render(<MemoryRouter><Budgets /></MemoryRouter>)
    expect(screen.getAllByRole('heading', { name: 'Anggaran' }).length).toBeGreaterThan(0)
    expect(screen.getByText('Terpakai')).toBeInTheDocument()
    expect(screen.getByText('Sudah Terpakai')).toBeInTheDocument()
    expect(screen.getAllByText('Sisa Anggaran').length).toBeGreaterThan(0)
  })

  it('menampilkan status over-budget dan navigasi bulan serta menu mobile', async () => {
    const user = userEvent.setup()
    const openMobileMenu = vi.fn()
    mockBudgets = [
      { id: 3, category: 'Hiburan', amount: 300000, month: currentMonth, year: currentYear },
    ]
    mockTransactions = [
      { id: 2, date: `${monthStr}-10`, note: 'Konser', type: 'expense', amount: 345000, category: 'Hiburan', wallet: 'Tunai' },
    ]

    renderBudgets(openMobileMenu)
    expect(screen.getByText(/Rp 45\.000 kelebihan/i)).toBeInTheDocument()
    expect(screen.getByText(/1 kategori melebihi batas/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Buka menu' }))
    expect(openMobileMenu).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: 'Bulan sebelumnya' }))
    expect(screen.getByText('Belum ada anggaran untuk bulan ini')).toBeInTheDocument()
  })

  it('menambah, mengedit, dan menghapus anggaran', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><Budgets /></MemoryRouter>)

    await user.click(screen.getAllByRole('button', { name: /Tambah anggaran/i })[0])
    const addDialog = screen.getByRole('dialog')
    await user.selectOptions(within(addDialog).getByLabelText('Kategori Pengeluaran'), 'Hiburan')
    await user.type(within(addDialog).getByLabelText('Jumlah Anggaran (Rp)'), '400000')
    await user.click(within(addDialog).getByRole('button', { name: 'Simpan Anggaran' }))

    expect(mocks.createBudget).toHaveBeenCalledWith({
      category: 'Hiburan',
      amount: 400000,
      month: currentMonth,
      year: currentYear,
    })

    await user.click(screen.getByRole('button', { name: 'Edit anggaran Makanan' }))
    const editDialog = screen.getByRole('dialog')
    const amountInput = within(editDialog).getByLabelText('Jumlah Anggaran (Rp)')
    await user.clear(amountInput)
    await user.type(amountInput, '750000')
    await user.click(within(editDialog).getByRole('button', { name: 'Simpan Anggaran' }))

    expect(mocks.updateBudget).toHaveBeenCalledWith(1, {
      category: 'Makanan',
      amount: 750000,
      month: currentMonth,
      year: currentYear,
    })

    await user.click(screen.getByRole('button', { name: 'Hapus anggaran Transportasi' }))
    const deleteDialog = screen.getByRole('dialog')
    await user.click(within(deleteDialog).getByRole('button', { name: 'Hapus' }))

    expect(mocks.deleteBudget).toHaveBeenCalledWith(2)
  })
})
