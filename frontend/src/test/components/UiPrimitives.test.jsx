import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import ModalSheet from '../../components/ui/ModalSheet'
import StatusPill, { Button } from '../../components/ui/StatusPill'
import SegmentedControl from '../../components/ui/SegmentedControl'

describe('UI Primitives', () => {
  it('ModalSheet merender dialog saat open=true dan menutup dengan Escape atau tombol tutup', () => {
    const onClose = vi.fn()
    render(
      <ModalSheet open={true} onClose={onClose} title="Tambah Transaksi" subtitle="Detail form">
        <div>Isi dialog</div>
      </ModalSheet>
    )

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('Tambah Transaksi')).toBeInTheDocument()
    expect(screen.getByText('Detail form')).toBeInTheDocument()
    expect(screen.getByText('Isi dialog')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Tutup' }))
    expect(onClose).toHaveBeenCalledTimes(1)

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('StatusPill dan Button merender varian sesuai desain', () => {
    render(
      <div>
        <StatusPill status="due" />
        <StatusPill status="scheduled" />
        <StatusPill status="auto" />
        <Button variant="primary">Simpan</Button>
        <Button variant="secondary">Batal</Button>
      </div>
    )

    expect(screen.getByText('Perlu bayar')).toBeInTheDocument()
    expect(screen.getByText('Terjadwal')).toBeInTheDocument()
    expect(screen.getByText('Auto-pay')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Simpan' })).toHaveClass('fm-cta-vermilion')
    expect(screen.getByRole('button', { name: 'Batal' })).toHaveClass('fm-pill-btn')
  })

  it('SegmentedControl mengganti tab aktif saat diklik', () => {
    const onChange = vi.fn()
    render(
      <SegmentedControl
        value="expense"
        onChange={onChange}
        variant="vermilion"
        options={[
          { value: 'expense', label: 'Pengeluaran' },
          { value: 'income', label: 'Pemasukan' },
          { value: 'transfer', label: 'Transfer' },
        ]}
      />
    )

    expect(screen.getByRole('tab', { name: 'Pengeluaran' })).toHaveAttribute('aria-selected', 'true')
    fireEvent.click(screen.getByRole('tab', { name: 'Pemasukan' }))
    expect(onChange).toHaveBeenCalledWith('income')
  })
})
