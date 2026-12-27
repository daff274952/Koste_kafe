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
            'net' => 0,
            'profit' => 0,
            'orders' => 0,
        ];
    }
    foreach ($orders as $o) {
        $key = date($keyFormat, strtotime($o['created_at']));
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
        'hpp_table' => hpp_table(),
    ]);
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
