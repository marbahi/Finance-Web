import { render, screen, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import Goals from '../../pages/Goals'

const mocks = vi.hoisted(() => ({
  createGoal: vi.fn(),
  updateGoal: vi.fn(),
  deleteGoal: vi.fn(),
  addGoalFund: vi.fn(),
}))

vi.mock('../../data/DummyContext', () => ({
  useDummy: () => ({
    loading: false,
    goals: [
      { id: 1, name: 'Beli Rumah', icon: 'House', target: 500000000, current: 50000000, deadline: '2028-12-31', color: '#2563eb', note: 'Tabungan rumah', status: 'active' },
      { id: 2, name: 'Mobil Baru', icon: 'Car', target: 200000000, current: 200000000, deadline: '', color: '#059669', note: 'Lunas!', status: 'achieved' },
    ],
    wallets: [
      { id: 1, name: 'Tunai', type: 'cash', balance: 500000, color: '#2563eb' },
    ],
    createGoal: mocks.createGoal,
    updateGoal: mocks.updateGoal,
    deleteGoal: mocks.deleteGoal,
    addGoalFund: mocks.addGoalFund,
  }),
}))

function renderGoals(openMobileMenu = vi.fn()) {
  function Wrapper() {
    return <Outlet context={{ openMobileMenu }} />
  }
  return render(
    <MemoryRouter initialEntries={['/goals']}>
      <Routes>
        <Route element={<Wrapper />}>
          <Route path="goals" element={<Goals />} />
        </Route>
      </Routes>
    </MemoryRouter>
  )
}

describe('Goals', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.createGoal.mockResolvedValue({ id: 99 })
    mocks.updateGoal.mockResolvedValue({ id: 1 })
    mocks.deleteGoal.mockResolvedValue({})
    mocks.addGoalFund.mockResolvedValue({ id: 1 })
  })

  it('menampilkan summary cards', () => {
    render(<MemoryRouter><Goals /></MemoryRouter>)
    expect(screen.getAllByText('Total Target').length).toBeGreaterThan(0)
    expect(screen.getByText('Terkumpul')).toBeInTheDocument()
    expect(screen.getAllByText('Sisa Target').length).toBeGreaterThan(0)
  })

  it('menampilkan daftar target', () => {
    render(<MemoryRouter><Goals /></MemoryRouter>)
    expect(screen.getByText('Beli Rumah')).toBeInTheDocument()
    expect(screen.getByText('Mobil Baru')).toBeInTheDocument()
  })

  it('menampilkan badge tercapai', () => {
    render(<MemoryRouter><Goals /></MemoryRouter>)
    const achievedCard = screen.getByText('Mobil Baru').closest('article')
    expect(within(achievedCard).getByText('Tercapai')).toBeInTheDocument()
  })

  it('membuka menu mobile saat tombol menu ditekan', async () => {
    const user = userEvent.setup()
    const openMobileMenu = vi.fn()
    renderGoals(openMobileMenu)

    await user.click(screen.getByRole('button', { name: 'Buka menu' }))
    expect(openMobileMenu).toHaveBeenCalledTimes(1)
  })

  it('menambah, mengedit, menambah dana, dan menghapus target', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><Goals /></MemoryRouter>)

    // Tambah target
    await user.click(screen.getByRole('button', { name: 'Tambah Target' }))
    const addDialog = screen.getByRole('dialog')
    await user.type(within(addDialog).getByLabelText('Nama Target'), 'Liburan Jepang')
    await user.type(within(addDialog).getByLabelText('Target (Rp)'), '15000000')
    await user.click(within(addDialog).getByRole('button', { name: 'Simpan Target' }))

    await waitFor(() => {
      expect(mocks.createGoal).toHaveBeenCalledWith(expect.objectContaining({
        name: 'Liburan Jepang',
        target: 15000000,
        current: 0,
      }))
    })

    // Edit target
    await user.click(screen.getByRole('button', { name: 'Edit Beli Rumah' }))
    const editDialog = screen.getByRole('dialog')
    const nameInput = within(editDialog).getByLabelText('Nama Target')
    await user.clear(nameInput)
    await user.type(nameInput, 'DP Rumah')
    await user.click(within(editDialog).getByRole('button', { name: 'Simpan Target' }))

    await waitFor(() => {
      expect(mocks.updateGoal).toHaveBeenCalledWith(1, expect.objectContaining({
        name: 'DP Rumah',
      }))
    })

    // Tambah dana target
    await user.click(screen.getByRole('button', { name: 'Tambah dana Beli Rumah' }))
    const fundDialog = screen.getByRole('dialog')
    const amountInput = within(fundDialog).getByLabelText('Jumlah Dana (Rp)')
    await user.clear(amountInput)
    await user.type(amountInput, '2500000')
    await user.click(within(fundDialog).getByRole('button', { name: 'Simpan Dana' }))

    await waitFor(() => {
      expect(mocks.addGoalFund).toHaveBeenCalledWith(1, 'Tunai', 2500000, expect.any(String))
    })

    // Hapus target
    await user.click(screen.getByRole('button', { name: 'Hapus Mobil Baru' }))
    const deleteDialog = screen.getByRole('dialog')
    await user.click(within(deleteDialog).getByRole('button', { name: 'Hapus' }))

    await waitFor(() => {
      expect(mocks.deleteGoal).toHaveBeenCalledWith(2)
    })
  })
})
