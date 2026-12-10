import { describe, it, expect, vi, beforeEach } from 'vitest'
import { buildAllDataCSV, exportAllDataCSV } from '../../utils/exportDataCsv'

describe('buildAllDataCSV', () => {
  it('mengekspor semua section dan baris data dengan delimiter semicolon', () => {
    const csv = buildAllDataCSV({
      transactions: [
        {
          id: 1,
          date: '2026-07-15',
          type: 'expense',
          amount: 25000,
          category: 'Makanan',
          subcategory: 'Bakso',
          wallet: 'Tunai',
          transferWallet: '',
          note: 'Makan siang; kantor',
          memo: 'Lunas',
        },
      ],
      wallets: [
        { id: 2, name: 'Tunai', type: 'cash', balance: 500000, initial: 100000, active: true, limit: 0, dueDate: '', statementDate: '' },
      ],
      categories: [
        { id: 3, name: 'Makanan', type: 'expense', active: true, subcategories: ['Bakso', 'Kopi'] },
      ],
    })

    expect(csv).toContain('[TRANSAKSI]')
    expect(csv).toContain('1;2026-07-15;expense;25000;Makanan;Bakso;Tunai;;"Makan siang; kantor";Lunas')
    expect(csv).toContain('[DOMPET]')
    expect(csv).toContain('2;Tunai;cash;500000;100000;Ya;0;;')
    expect(csv).toContain('[KATEGORI]')
    expect(csv).toContain('3;Makanan;expense;Ya;Bakso, Kopi')
    expect(csv).toContain('[ANGGARAN]')
    expect(csv).toContain('[HUTANG & PIUTANG]')
    expect(csv).toContain('[TARGET]')
    expect(csv).toContain('[TRANSAKSI BERULANG]')
    expect(csv).toContain('[TEMPLATE]')
  })

  it('tetap menghasilkan header valid saat data kosong', () => {
    const csv = buildAllDataCSV({})
    expect(csv).toContain('[TRANSAKSI]\nID;Tanggal;Tipe;Jumlah;Kategori;Subkategori;Dompet;Dompet Tujuan;Catatan;Memo')
  })
})

describe('exportAllDataCSV', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    window.URL.createObjectURL = vi.fn(() => 'blob:mock-url')
    window.URL.revokeObjectURL = vi.fn()
  })

  it('memicu unduhan CSV dengan nama file bertanggal', () => {
    const filename = exportAllDataCSV({ transactions: [] }, new Date('2026-12-11T00:00:00Z'))
    expect(filename).toBe('finance-monitor-data-2026-12-11.csv')
    expect(window.URL.createObjectURL).toHaveBeenCalledTimes(1)
    expect(window.URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-url')
  })
})
