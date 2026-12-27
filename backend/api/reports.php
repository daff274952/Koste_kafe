<?php
declare(strict_types=1);

const BULAN = [1 => 'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];

/** Laporan laba & HPP. HPP memakai nilai yang tercatat saat struk dicetak. */
function reports_index(): void
{
    $to = new DateTimeImmutable(query_date('to') ?? 'today');
    $from = new DateTimeImmutable(query_date('from') ?? substr(value('SELECT MIN(created_at) FROM orders') ?? date('Y-m-d'), 0, 10));
    if ($from > $to) {
        [$from, $to] = [$to, $from];
    }
    $range = [$from->format('Y-m-d 00:00:00'), $to->format('Y-m-d 23:59:59')];
    $orders = rows('SELECT * FROM orders WHERE created_at BETWEEN ? AND ? ORDER BY id', $range);
    $items = rows('SELECT i.* FROM order_items i JOIN orders o ON o.id = i.order_id WHERE o.created_at BETWEEN ? AND ? ORDER BY i.id', $range);

    // Grafik: per hari bila <= 62 hari, selain itu per bulan.
    $monthly = $from->diff($to)->days + 1 > 62;
    $keyFormat = $monthly ? 'Y-m' : 'Y-m-d';
    $series = [];
    for ($d = $from; $d <= $to; $d = $d->modify($monthly ? 'first day of next month' : '+1 day')) {
        $month = BULAN[(int) $d->format('n')];
        $series[$d->format($keyFormat)] = [
            'key' => $d->format($keyFormat),
            'label' => $monthly ? $month.' '.$d->format('y') : $d->format('j').' '.$month,
            'gross' => 0,
            'discount' => 0,
            'net' => 0,
            'hpp' => 0.0,
            'profit' => 0,
            'tax' => 0,
            'total' => 0,
            'orders' => 0,
        ];
    }
    foreach ($orders as $o) {
        $key = date($keyFormat, strtotime($o['created_at']));
        foreach (['discount', 'hpp', 'tax', 'total'] as $c) {
            $series[$key][$c] += $o[$c];
        }
        $series[$key]['gross'] += $o['subtotal'];
        $series[$key]['net'] += $o['subtotal'] - $o['discount'];
        $series[$key]['profit'] += $o['subtotal'] - $o['discount'] - $o['hpp'];
        $series[$key]['orders']++;
    }

    $perMenu = [];
    foreach ($items as $it) {
        $k = $it['menu_id'] ?? 'n:'.$it['menu_name'];
        $perMenu[$k] ??= ['menu_id' => $it['menu_id'], 'name' => $it['menu_name'], 'qty' => 0, 'sales' => 0, 'hpp' => 0.0];
        $perMenu[$k]['qty'] += $it['qty'];
        $perMenu[$k]['sales'] += $it['subtotal'];
        $perMenu[$k]['hpp'] += $it['unit_hpp'] * $it['qty'];
    }
    foreach ($perMenu as &$r) {
        $r['hpp'] = round($r['hpp'], 2);
        $r['profit'] = round($r['sales'] - $r['hpp'], 2);
        $r['margin'] = margin($r['profit'], $r['sales']);
    }
    unset($r);
    usort($perMenu, fn ($a, $b) => $b['profit'] <=> $a['profit']);

    $sum = fn (string $c) => array_sum(array_column($orders, $c));
    $net = $sum('subtotal') - $sum('discount');
    $profit = $net - $sum('hpp');
    $n = count($orders);

    json([
        'from' => $from->format('Y-m-d'),
        'to' => $to->format('Y-m-d'),
        'group' => $monthly ? 'month' : 'day',
        'summary' => [
            'orders' => $n,
            'gross' => $sum('subtotal'),
            'discount' => $sum('discount'),
            'net' => $net,
            'tax' => $sum('tax'),
            'hpp' => round($sum('hpp'), 2),
            'profit' => round($profit, 2),
            'margin' => margin($profit, $net),
            'average' => $n ? (int) round($net / $n) : 0,
            'items_sold' => array_sum(array_column($items, 'qty')),
        ],
        'series' => array_values($series),
        'per_menu' => $perMenu,
        'payments' => group_orders($orders, 'payment_method'),
        'cashiers' => group_orders($orders, 'cashier_name'),
        'hpp_table' => hpp_table(),
    ]);
}

/** Jumlah transaksi dan uang diterima (termasuk pajak) per metode bayar atau per kasir. */
function group_orders(array $orders, string $column): array
{
    $out = [];
    foreach ($orders as $o) {
        $out[$o[$column]] ??= ['name' => $o[$column], 'orders' => 0, 'total' => 0];
        $out[$o[$column]]['orders']++;
        $out[$o[$column]]['total'] += $o['total'];
    }
    usort($out, fn ($a, $b) => $b['total'] <=> $a['total']);

    return $out;
}

const MAKS_HARI_EKSPOR = 93;

/** Daftar transaksi beserta itemnya untuk ekspor Excel. */
function reports_orders(): void
{
    $from = query_date('from') ?? fail('Tanggal awal wajib diisi.', 422, 'from');
    $to = query_date('to') ?? fail('Tanggal akhir wajib diisi.', 422, 'to');
    if ($from > $to) {
        fail('Tanggal awal harus sebelum tanggal akhir.', 422, 'from');
    }
    if ((new DateTimeImmutable($from))->diff(new DateTimeImmutable($to))->days >= MAKS_HARI_EKSPOR) {
        fail('Ekspor maksimal '.MAKS_HARI_EKSPOR.' hari. Pilih laporan bulanan.', 422, 'from');
    }
    $range = ["$from 00:00:00", "$to 23:59:59"];
    $out = [];
    foreach (rows('SELECT id, number, created_at, cashier_name, customer_name, payment_method, promo_code, subtotal, discount, tax, total, hpp FROM orders WHERE created_at BETWEEN ? AND ? ORDER BY id', $range) as $o) {
        $out[$o['id']] = ['hpp' => (float) $o['hpp'], 'items' => []] + $o;
    }
    $items = rows('SELECT i.order_id, i.menu_name, i.options, i.note, i.qty, i.unit_price, i.subtotal, i.unit_hpp FROM order_items i JOIN orders o ON o.id = i.order_id WHERE o.created_at BETWEEN ? AND ? ORDER BY i.id', $range);
    foreach ($items as $i) {
        if (isset($out[$i['order_id']])) {
            $out[$i['order_id']]['items'][] = [
                'menu_name' => $i['menu_name'],
                'options_label' => options_label(json_decode($i['options'] ?? '[]', true) ?: []),
                'note' => $i['note'],
                'qty' => $i['qty'],
                'unit_price' => $i['unit_price'],
                'subtotal' => $i['subtotal'],
                'hpp' => round($i['unit_hpp'] * $i['qty'], 2),
            ];
        }
    }
    json(array_values($out));
}

/** HPP per porsi setiap menu. Menu dengan resep panas dan dingin tampil dua baris. */
function hpp_table(): array
{
    $table = [];
    foreach (load_menus() as $m) {
        $variants = $m['recipe_hot'] || $m['options']['price_hot'] !== null ? ['cold' => ' (Dingin)', 'hot' => ' (Panas)'] : ['' => ''];
        foreach ($variants as $mood => $suffix) {
            $recipe = recipe_for($m, $mood);
            $hpp = hpp_for($m, 'M', $mood);
            $price = price_for($m, 'M', $mood);
            $table[] = [
                'menu_id' => $m['id'],
                'name' => $m['name'].$suffix,
                'price' => $price,
                'hpp' => round($hpp, 2),
                'profit' => round($price - $hpp, 2),
                'margin' => margin($price - $hpp, $price),
                'has_recipe' => (bool) $recipe,
                'cost_missing' => cost_missing($recipe),
            ];
        }
    }

    return $table;
}

function margin(float $profit, int $sales): ?float
{
    return $sales > 0 ? round($profit / $sales * 100, 1) : null;
}
