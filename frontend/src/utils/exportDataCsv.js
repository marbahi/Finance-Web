import { csvCell, downloadCSV } from './reportCsv'

const EXPORT_SECTIONS = [
  {
    title: 'TRANSAKSI',
    key: 'transactions',
    columns: [
      { header: 'ID', get: (r) => r.id },
      { header: 'Tanggal', get: (r) => r.date },
      { header: 'Tipe', get: (r) => r.type },
      { header: 'Jumlah', get: (r) => r.amount },
      { header: 'Kategori', get: (r) => r.category },
      { header: 'Subkategori', get: (r) => r.subcategory },
      { header: 'Dompet', get: (r) => r.wallet },
      { header: 'Dompet Tujuan', get: (r) => r.transferWallet },
      { header: 'Catatan', get: (r) => r.note },
      { header: 'Memo', get: (r) => r.memo },
    ],
  },
  {
    title: 'DOMPET',
    key: 'wallets',
    columns: [
      { header: 'ID', get: (r) => r.id },
      { header: 'Nama', get: (r) => r.name },
      { header: 'Tipe', get: (r) => r.type },
      { header: 'Saldo', get: (r) => r.balance },
      { header: 'Saldo Awal', get: (r) => r.initial },
      { header: 'Aktif', get: (r) => (r.active ? 'Ya' : 'Tidak') },
      { header: 'Limit Kredit', get: (r) => r.limit },
      { header: 'Tanggal Jatuh Tempo', get: (r) => r.dueDate },
      { header: 'Tanggal Cetak', get: (r) => r.statementDate },
    ],
  },
  {
    title: 'KATEGORI',
    key: 'categories',
    columns: [
      { header: 'ID', get: (r) => r.id },
      { header: 'Nama', get: (r) => r.name },
      { header: 'Tipe', get: (r) => r.type },
      { header: 'Aktif', get: (r) => (r.active ? 'Ya' : 'Tidak') },
      { header: 'Subkategori', get: (r) => (Array.isArray(r.subcategories) ? r.subcategories.join(', ') : '') },
    ],
  },
  {
    title: 'ANGGARAN',
    key: 'budgets',
    columns: [
      { header: 'ID', get: (r) => r.id },
      { header: 'Kategori', get: (r) => r.category },
      { header: 'Jumlah', get: (r) => r.amount },
      { header: 'Terpakai', get: (r) => r.spent },
      { header: 'Bulan', get: (r) => r.month },
      { header: 'Tahun', get: (r) => r.year },
      { header: 'Catatan', get: (r) => r.note },
    ],
  },
  {
    title: 'HUTANG & PIUTANG',
    key: 'debts',
    columns: [
      { header: 'ID', get: (r) => r.id },
      { header: 'Nama', get: (r) => r.name },
      { header: 'Tipe', get: (r) => r.type },
      { header: 'Pihak', get: (r) => r.person },
      { header: 'Jumlah', get: (r) => r.amount },
      { header: 'Terbayar', get: (r) => r.paid },
      { header: 'Tanggal Pinjam', get: (r) => r.lendDate },
      { header: 'Jatuh Tempo', get: (r) => r.dueDate },
      { header: 'Status', get: (r) => r.status },
    ],
  },
  {
    title: 'TARGET',
    key: 'goals',
    columns: [
      { header: 'ID', get: (r) => r.id },
      { header: 'Nama', get: (r) => r.name },
      { header: 'Target', get: (r) => r.target },
      { header: 'Terkumpul', get: (r) => r.current },
      { header: 'Tenggat', get: (r) => r.deadline },
      { header: 'Tanggal Tercapai', get: (r) => r.achieveDate },
      { header: 'Status', get: (r) => r.status },
    ],
  },
  {
    title: 'TRANSAKSI BERULANG',
    key: 'recurring',
    columns: [
      { header: 'ID', get: (r) => r.id },
      { header: 'Nama', get: (r) => r.name },
      { header: 'Tipe', get: (r) => r.type },
      { header: 'Jumlah', get: (r) => r.amount },
      { header: 'Kategori', get: (r) => r.category },
      { header: 'Dompet', get: (r) => r.wallet },
      { header: 'Frekuensi', get: (r) => r.frequency },
      { header: 'Tanggal Berikutnya', get: (r) => r.nextDate },
      { header: 'Status', get: (r) => r.status },
      { header: 'Catatan', get: (r) => r.note },
    ],
  },
  {
    title: 'TEMPLATE',
    key: 'templates',
    columns: [
      { header: 'ID', get: (r) => r.id },
      { header: 'Nama', get: (r) => r.name },
      { header: 'Tipe', get: (r) => r.type },
      { header: 'Jumlah', get: (r) => r.amount },
      { header: 'Kategori', get: (r) => r.category },
      { header: 'Subkategori', get: (r) => r.subcategory },
      { header: 'Dompet', get: (r) => r.wallet },
      { header: 'Catatan', get: (r) => r.note },
      { header: 'Memo', get: (r) => r.memo },
    ],
  },
]

/**
 * Membangun CSV gabungan untuk seluruh entitas data Finance Monitor.
 * Menggunakan delimiter semicolon dan escaping via csvCell agar rapi di Excel Indonesia.
 */
export function buildAllDataCSV(data = {}) {
  const blocks = EXPORT_SECTIONS.map((section) => {
    const rows = Array.isArray(data[section.key]) ? data[section.key] : []
    const lines = [
      `[${section.title}]`,
      section.columns.map((c) => csvCell(c.header)).join(';'),
    ]
    rows.forEach((row) => {
      lines.push(section.columns.map((c) => csvCell(c.get(row))).join(';'))
    })
    return lines.join('\n')
  })

  return blocks.join('\n\n')
}

/**
 * Mengunduh seluruh data aplikasi sebagai file CSV berstempel tanggal.
 */
export function exportAllDataCSV(data, date = new Date()) {
  const csv = buildAllDataCSV(data)
  const dateStamp = date.toISOString().slice(0, 10)
  const filename = `finance-monitor-data-${dateStamp}.csv`
  downloadCSV(filename, csv)
  return filename
}
