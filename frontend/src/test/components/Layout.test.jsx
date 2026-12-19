import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AuthProvider } from '../../context/AuthContext'
import Layout from '../../components/Layout'

function renderLayout(initialRoute = '/') {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <AuthProvider>
        <Layout />
      </AuthProvider>
    </MemoryRouter>
  )
}

describe('Layout', () => {
  it('menampilkan judul Finance Monitor', () => {
    const { container } = renderLayout('/')
    const titles = container.querySelectorAll('h1')
    const match = Array.from(titles).find(el => el.textContent === 'Finance Monitor')
    expect(match).toBeTruthy()
  })

  it('menampilkan semua navigasi menu di sidebar', () => {
    const { container } = renderLayout('/')
    const links = container.querySelectorAll('a')
    const labels = ['Dashboard', 'Transaksi', 'Dompet', 'Kategori', 'Anggaran', 'Hutang', 'Target', 'Berulang', 'Template', 'Laporan', 'Pengaturan']
    labels.forEach(label => {
      const found = Array.from(links).find(l => l.textContent.includes(label))
      expect(found).toBeTruthy()
    })
  })

  it('menampilkan workspace switcher dan kartu anggaran di sidebar meski tanpa DummyProvider', () => {
    renderLayout('/')
    expect(screen.getByText(/0 dompet · IDR/i)).toBeInTheDocument()
    expect(screen.getByText(/^Anggaran /)).toBeInTheDocument()
    expect(screen.getByText(/menuju tutup bulan/i)).toBeInTheDocument()
  })

  it('membuka dan menutup mobile menu drawer 11 fitur', () => {
    renderLayout('/')
    const menuButton = screen.getByRole('button', { name: 'Menu' })
    fireEvent.click(menuButton)

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('Semua Menu Finance Monitor')).toBeInTheDocument()
    expect(screen.getByText('11 fitur lengkap dari versi desktop')).toBeInTheDocument()

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
