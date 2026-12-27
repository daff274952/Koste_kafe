import { buildXlsx, colName, download, excelDate, ST } from './xlsx.js'

const NUMERIC = [ST.rp, ST.int, ST.pct]
/** Judul kolom; kolom angka (menurut gayanya, atau semua selain yang pertama) rata kanan. */
const head = (names, styles) => names.map((v, i) => ({ v, s: (styles ? NUMERIC.includes(styles[i]) : i > 0) ? ST.headNum : ST.head }))
const rp = (v) => ({ v, s: ST.rp })
const int = (v) => ({ v, s: ST.int })

/** Tabel dengan judul kolom di baris 1 dan baris total berisi rumus. cols: [judul, lebar, gaya, ambil nilai, dijumlahkan?] */
function table(name, cols, list) {
  const last = list.length + 1
  const rows = [head(cols.map((c) => c[0]), cols.map((c) => c[2])), ...list.map((x) => cols.map(([, , s, get]) => ({ v: get(x), s })))]
  if (list.length) {
    rows.push(cols.map(([, , s, get, sum], i) => {
      if (i === 0) return { v: 'Total', s: ST.bold }
      if (!sum) return { v: '', s: ST.bold }
      return { f: `SUM(${colName(i)}2:${colName(i)}${last})`, v: list.reduce((a, x) => a + get(x), 0), s: s === ST.rp ? ST.boldRp : ST.boldInt }
    }))
  }
  return { name, rows, widths: cols.map((c) => c[1]), freeze: 1, filter: `A1:${colName(cols.length - 1)}${last}`, landscape: true }
}

/** Unduh laporan sebagai .xlsx: Ringkasan, Harian, Per Menu, Transaksi, dan Rincian Item. */
export function exportReport({ data, orders, settings, label, file }) {
  const s = data.summary
  const group = (title, list) => [
    [], head([title, 'Uang masuk', 'Transaksi']),
    ...list.map((x) => [x.name, rp(x.total), int(x.orders)]),
  ]
  const summary = [
    [{ v: `Laporan ${label}`, s: ST.title }],
    [settings.cafe_name],
    [{ v: `Periode ${data.from.split('-').reverse().join('/')} sampai ${data.to.split('-').reverse().join('/')}`, s: ST.note }],
    [],
    head(['Ringkasan', 'Nilai', '']),
    ['Penjualan kotor', rp(s.gross)], // baris 6
    ['Diskon promo', rp(s.discount)],
    ['Penjualan bersih', { f: 'B6-B7', v: s.net, s: ST.rp }],
    ['HPP (biaya bahan)', rp(s.hpp)],
    [{ v: 'Laba kotor', s: ST.bold }, { f: 'B8-B9', v: s.profit, s: ST.boldRp }],
    ['Margin laba', { f: 'IF(B8=0,0,B10/B8)', v: s.net ? s.profit / s.net : 0, s: ST.pct }],
    ['Pajak dipungut (bukan pendapatan)', rp(s.tax)],
    ['Uang masuk termasuk pajak', { f: 'B8+B12', v: s.net + s.tax, s: ST.rp }],
    ['Jumlah transaksi', int(s.orders)],
    ['Item terjual', int(s.items_sold)],
    ['Rata-rata per transaksi', { f: 'IF(B14=0,0,B8/B14)', v: s.orders ? s.net / s.orders : 0, s: ST.rp }],
    ...(s.orders ? [...group('Metode pembayaran', data.payments), ...group('Kasir', data.cashiers)] : []),
    [],
    [{ v: 'Laba kotor belum dikurangi gaji, sewa, dan biaya lain.', s: ST.note }],
  ]
  const perDay = data.group === 'day'
  const items = orders.flatMap((o) => o.items.map((i) => ({ ...i, o })))

  download(buildXlsx([
    { name: 'Ringkasan', rows: summary, widths: [38, 20, 14] },
    table(perDay ? 'Harian' : 'Per Bulan', [
      perDay ? ['Tanggal', 13, ST.date, (d) => excelDate(d.key)] : ['Bulan', 13, ST.text, (d) => d.label],
      ['Transaksi', 12, ST.int, (d) => d.orders, true],
      ['Penjualan kotor', 17, ST.rp, (d) => d.gross, true],
      ['Diskon', 14, ST.rp, (d) => d.discount, true],
      ['Penjualan bersih', 17, ST.rp, (d) => d.net, true],
      ['HPP', 15, ST.rp, (d) => d.hpp, true],
      ['Laba kotor', 16, ST.rp, (d) => d.profit, true],
      ['Pajak', 14, ST.rp, (d) => d.tax, true],
      ['Uang masuk', 16, ST.rp, (d) => d.total, true],
    ], data.series),
    table('Per Menu', [
      ['Menu', 30, ST.text, (m) => m.name],
      ['Terjual', 11, ST.int, (m) => m.qty, true],
      ['Penjualan', 17, ST.rp, (m) => m.sales, true],
      ['HPP', 16, ST.rp, (m) => m.hpp, true],
      ['Laba (sebelum diskon)', 24, ST.rp, (m) => m.profit, true],
      ['Margin', 11, ST.pct, (m) => (m.margin ?? 0) / 100],
    ], data.per_menu),
    table('Transaksi', [
      ['No. struk', 12, ST.text, (o) => '#' + o.number],
      ['Waktu', 18, ST.time, (o) => excelDate(o.created_at)],
      ['Kasir', 18, ST.text, (o) => o.cashier_name],
      ['Pelanggan', 18, ST.text, (o) => o.customer_name],
      ['Pembayaran', 14, ST.text, (o) => o.payment_method],
      ['Promo', 12, ST.text, (o) => o.promo_code],
      ['Penjualan kotor', 17, ST.rp, (o) => o.subtotal, true],
      ['Diskon', 14, ST.rp, (o) => o.discount, true],
      ['Pajak', 14, ST.rp, (o) => o.tax, true],
      ['Total', 16, ST.rp, (o) => o.total, true],
      ['HPP', 15, ST.rp, (o) => o.hpp, true],
      ['Laba kotor', 16, ST.rp, (o) => o.subtotal - o.discount - o.hpp, true],
    ], orders),
    table('Rincian Item', [
      ['No. struk', 12, ST.text, (i) => '#' + i.o.number],
      ['Waktu', 18, ST.time, (i) => excelDate(i.o.created_at)],
      ['Menu', 28, ST.text, (i) => i.menu_name],
      ['Pilihan', 30, ST.text, (i) => i.options_label],
      ['Catatan', 26, ST.text, (i) => i.note],
      ['Jumlah', 11, ST.int, (i) => i.qty, true],
      ['Harga', 14, ST.rp, (i) => i.unit_price],
      ['Subtotal', 16, ST.rp, (i) => i.subtotal, true],
      ['HPP', 15, ST.rp, (i) => i.hpp, true],
    ], items),
  ]), `${file.replace(/[\\/:*?"<>|]/g, '-')}.xlsx`)
}
