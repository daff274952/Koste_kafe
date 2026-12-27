<?php
declare(strict_types=1);

const METODE_BAYAR = ['Tunai', 'Kartu Debit', 'E-Wallet'];
const PER_HALAMAN = 30;

function orders_index(): void
{
    $where = [];
    $params = [];
    if ($from = query_date('from')) {
        $where[] = 'created_at >= ?';
        $params[] = "$from 00:00:00";
    }
    if ($to = query_date('to')) {
        $where[] = 'created_at <= ?';
        $params[] = "$to 23:59:59";
    }
    $sql = 'FROM orders'.($where ? ' WHERE '.implode(' AND ', $where) : '');
    $total = (int) value("SELECT COUNT(*) $sql", $params);
    $page = max(1, min(1000000, (int) ($_GET['page'] ?? 1)));
    $orders = rows("SELECT * $sql ORDER BY id DESC LIMIT ".PER_HALAMAN.' OFFSET '.($page - 1) * PER_HALAMAN, $params);

    $today = date('Y-m-d 00:00:00');
    $sum = row('SELECT COUNT(*) AS n, COALESCE(SUM(total), 0) AS total FROM orders WHERE created_at >= ?', [$today]);
    $qty = value('SELECT COALESCE(SUM(i.qty), 0) FROM order_items i JOIN orders o ON o.id = i.order_id WHERE o.created_at >= ?', [$today]);

    json([
        'data' => array_map('order_json', with_items($orders)),
        'meta' => [
            'current_page' => $page,
            'last_page' => max(1, (int) ceil($total / PER_HALAMAN)),
            'per_page' => PER_HALAMAN,
            'total' => $total,
        ],
        'today' => ['orders' => $sum['n'], 'total' => (int) $sum['total'], 'items' => (int) $qty],
    ]);
}

function orders_show(int $id): void
{
    json(order_json(with_items([find_or_fail('orders', $id)])[0]));
}

function orders_store(): void
{
    $body = body();
    $v = new Validator($body);
    $method = $v->choice('payment_method', 'Metode pembayaran', METODE_BAYAR);
    $promoId = $v->int('promo_id', 'Promo', false);
    $cash = $v->int('cash_received', 'Uang diterima', false);
    $customer = $v->text('customer_name', 'Nama pelanggan', 60, false);
    $requestId = $v->text('request_id', 'Kode permintaan', 32, false);
    if ($requestId !== null && ! preg_match('/^[0-9a-f]{32}$/D', $requestId)) {
        $v->error('request_id', 'Kode permintaan tidak valid.');
    }
    $list = is_array($body['items'] ?? null) ? $body['items'] : [];
    if (! $list) {
        $v->error('items', 'Tagihan masih kosong.');
    }
    $v->check();

    $items = [];
    foreach ($list as $item) {
        $i = new Validator(is_array($item) ? $item : []);
        $items[] = [
            'menu_id' => $i->int('menu_id', 'Menu', min: 1),
            'qty' => $i->int('qty', 'Jumlah', min: 1, max: 999),
            'mood' => $i->choice('mood', 'Suhu', ['hot', 'cold'], false),
            'size' => $i->choice('size', 'Ukuran', ['S', 'M', 'L'], false),
            'sugar' => $i->choice('sugar', 'Gula', [30, 50, 70], false),
            'ice' => $i->choice('ice', 'Es', [30, 50, 70], false),
            'note' => $i->text('note', 'Catatan', 100, false),
        ];
        $i->check();
    }

    try {
        $id = transaction(function () use ($items, $promoId, $method, $cash, $customer, $requestId) {
            if ($requestId === null) {
                return checkout($items, $promoId, $method, $cash, $customer);
            }
            q('INSERT INTO order_requests (request_id, created_at) VALUES (?, ?)', [$requestId, now()]);
            $id = checkout($items, $promoId, $method, $cash, $customer);
            q('UPDATE order_requests SET order_id = ? WHERE request_id = ?', [$id, $requestId]);

            return $id;
        });
    } catch (PDOException $e) {
        // Permintaan yang sama sudah tersimpan (mis. jawaban pertama hilang karena internet putus): kirim struk yang sama.
        $id = $requestId === null || ($e->errorInfo[1] ?? 0) !== 1062 ? null
            : value('SELECT o.id FROM order_requests r JOIN orders o ON o.id = r.order_id WHERE r.request_id = ? AND o.user_id = ?', [$requestId, current_user()['id']]);
        if ($id === null) {
            throw $e;
        }
    }
    json(order_json(with_items([find_or_fail('orders', $id)])[0]), 201);
}

/**
 * Harga, diskon, pajak, dan HPP dihitung ulang dari database (harga dari browser tidak dipercaya),
 * lalu stok bahan dipotong. Harus dipanggil di dalam transaction().
 */
function checkout(array $items, ?int $promoId, string $method, ?int $cash, ?string $customer): int
{
    $user = current_user();
    $menus = load_menus(array_values(array_unique(array_column($items, 'menu_id'))));
    $lines = [];
    $need = []; // id bahan => jumlah dibutuhkan
    $subtotal = 0;
    $hpp = 0.0;

    foreach ($items as $i => $item) {
        $menu = $menus[$item['menu_id']] ?? null;
        if (! $menu || ! $menu['is_active']) {
            fail('Menu tidak ditemukan atau nonaktif.', 422, "items.$i");
        }
        if (! $menu['recipe']) {
            fail("{$menu['name']} belum punya resep.", 422, "items.$i");
        }
        $options = clean_options($menu['options'], $item);
        $size = $options['size'] ?? null;
        $qty = $item['qty'];
        $mood = $options['mood'] ?? null;
        $price = price_for($menu, $size, $mood);
        $unitHpp = round(hpp_for($menu, $size, $mood), 2);

        foreach (recipe_for($menu, $mood) as $r) {
            $need[$r['ingredient_id']] = ($need[$r['ingredient_id']] ?? 0) + $r['qty'] * size_factor($menu, $size) * $qty;
        }
        $subtotal += $price * $qty;
        $hpp += $unitHpp * $qty;
        $lines[] = [
            'menu_id' => $menu['id'],
            'menu_name' => $menu['name'],
            'options' => $options ? json_encode($options) : null,
            'note' => $item['note'],
            'qty' => $qty,
            'unit_price' => $price,
            'unit_hpp' => $unitHpp,
            'subtotal' => $price * $qty,
        ];
    }

    // Kunci baris bahan agar dua kasir tidak memakai stok yang sama.
    $stock = [];
    foreach (rows('SELECT id, name, unit, stock FROM ingredients WHERE id IN ('.placeholders($need).') ORDER BY id FOR UPDATE', array_keys($need)) as $b) {
        $stock[$b['id']] = $b;
    }
    foreach ($need as $id => $amount) {
        $b = $stock[$id];
        if ($b['stock'] + 1e-9 < $amount) {
            fail("Stok {$b['name']} tidak cukup (butuh ".num($amount)." {$b['unit']}, sisa ".num((float) $b['stock'])." {$b['unit']}).", 422, 'items');
        }
    }

    $promo = null;
    $discount = 0;
    if ($promoId) {
        $promo = row('SELECT * FROM promos WHERE id = ? AND is_active = 1', [$promoId]) ?? fail('Promo tidak berlaku.', 422, 'promo_id');
        $discount = promo_discount($promo, $subtotal);
    }

    $taxRate = all_settings()['tax_rate'];
    $tax = (int) round(($subtotal - $discount) * $taxRate / 100);
    $total = $subtotal - $discount + $tax;

    if ($method === 'Tunai') {
        $cash ??= 0;
        if ($cash < $total) {
            fail('Uang diterima kurang dari total.', 422, 'cash_received');
        }
    } else {
        $cash = null;
    }

    $number = 1 + max(
        1000,
        (int) value('SELECT MAX(number) FROM orders FOR UPDATE'),
        (int) value("SELECT value FROM settings WHERE `key` = 'last_order_number' FOR UPDATE") // struk terakhir yang dihapus
    );
    $orderId = insert('orders', [
        'number' => $number,
        'user_id' => $user['id'],
        'cashier_name' => $user['name'],
        'customer_name' => $customer,
        'payment_method' => $method,
        'promo_code' => $promo['code'] ?? null,
        'subtotal' => $subtotal,
        'discount' => $discount,
        'tax_rate' => $taxRate,
        'tax' => $tax,
        'total' => $total,
        'cash_received' => $cash,
        'change_amount' => $cash === null ? 0 : $cash - $total,
        'hpp' => round($hpp, 2),
        'created_at' => now(),
        'updated_at' => now(),
    ]);
    foreach ($lines as $line) {
        insert('order_items', ['order_id' => $orderId] + $line);
    }
    foreach ($need as $id => $amount) {
        $after = round($stock[$id]['stock'] - $amount, 2);
        update('ingredients', $id, ['stock' => $after, 'updated_at' => now()]);
        log_stock($id, 'sale', -$amount, $after, "Struk #$number", $orderId);
    }

    return $orderId;
}

/** Ubah transaksi: pelanggan, pembayaran, catatan, jumlah, atau buang item. Harga satuan tetap seperti di struk. */
function orders_update(int $id): void
{
    find_or_fail('orders', $id);
    $body = body();
    $v = new Validator($body);
    $method = $v->choice('payment_method', 'Metode pembayaran', METODE_BAYAR);
    $cash = $v->int('cash_received', 'Uang diterima', false);
    $customer = $v->text('customer_name', 'Nama pelanggan', 60, false);
    $list = is_array($body['items'] ?? null) ? $body['items'] : [];
    if (! $list) {
        $v->error('items', 'Transaksi minimal berisi 1 item. Untuk membatalkan semuanya, hapus transaksinya.');
    }
    $v->check();

    $changes = []; // id item => [jumlah, catatan]
    foreach ($list as $item) {
        $i = new Validator(is_array($item) ? $item : []);
        $itemId = $i->int('id', 'Item', min: 1);
        $qty = $i->int('qty', 'Jumlah', min: 1, max: 999);
        $note = $i->text('note', 'Catatan', 100, false);
        $i->check();
        $changes[$itemId] = [$qty, $note];
    }

    transaction(function () use ($id, $method, $cash, $customer, $changes) {
        $order = row('SELECT * FROM orders WHERE id = ? FOR UPDATE', [$id]) ?? fail('Data tidak ditemukan.', 404);
        $items = array_column(rows('SELECT * FROM order_items WHERE order_id = ? ORDER BY id', [$id]), null, 'id');
        if (array_diff_key($changes, $items)) {
            fail('Item tidak ada di transaksi ini. Muat ulang halaman.', 422, 'items');
        }

        $menus = load_menus(array_values(array_unique(array_filter(array_column($items, 'menu_id')))));
        $need = []; // id bahan => tambahan pemakaian (negatif = dikembalikan)
        $subtotal = 0;
        $hpp = 0.0;
        foreach ($items as $itemId => $it) {
            [$qty, $note] = $changes[$itemId] ?? [0, null];
            $diff = $qty - $it['qty'];
            if ($diff !== 0) {
                $menu = $menus[$it['menu_id']] ?? fail("Jumlah {$it['menu_name']} tidak bisa diubah karena menunya sudah dihapus.", 422, 'items');
                $options = json_decode($it['options'] ?? '[]', true);
                $size = $options['size'] ?? null;
                foreach (recipe_for($menu, $options['mood'] ?? null) as $r) {
                    $need[$r['ingredient_id']] = ($need[$r['ingredient_id']] ?? 0) + $r['qty'] * ($size ? FAKTOR_UKURAN[$size] : 1) * $diff;
                }
            }
            if ($qty === 0) {
                q('DELETE FROM order_items WHERE id = ?', [$itemId]);
                continue;
            }
            update('order_items', $itemId, ['qty' => $qty, 'note' => $note, 'subtotal' => $it['unit_price'] * $qty]);
            $subtotal += $it['unit_price'] * $qty;
            $hpp += $it['unit_hpp'] * $qty;
        }

        $discount = order_discount($order, $subtotal);
        $tax = (int) round(($subtotal - $discount) * $order['tax_rate'] / 100);
        $total = $subtotal - $discount + $tax;
        $cash = $method === 'Tunai' ? $cash ?? 0 : null;
        if ($cash !== null && $cash < $total) {
            fail('Uang diterima kurang dari total.', 422, 'cash_received');
        }
        $before = order_summary($order, $items);
        move_order_stock($order, $need, 'diubah');
        update('orders', $id, [
            'customer_name' => $customer,
            'payment_method' => $method,
            'subtotal' => $subtotal,
            'discount' => $discount,
            'tax' => $tax,
            'total' => $total,
            'cash_received' => $cash,
            'change_amount' => $cash === null ? 0 : $cash - $total,
            'hpp' => round($hpp, 2),
            'updated_at' => now(),
        ]);
        $new = with_items([find_or_fail('orders', $id)])[0];
        if ($before !== $after = order_summary($new, $new['items'])) {
            log_activity("Struk #{$order['number']} diubah. Sebelum: $before. Sesudah: $after");
        }
    });
    json(order_json(with_items([find_or_fail('orders', $id)])[0]));
}

/** Hapus transaksi dan kembalikan semua bahan yang dipotongnya. */
function orders_destroy(int $id): void
{
    find_or_fail('orders', $id);
    transaction(function () use ($id) {
        $order = row('SELECT * FROM orders WHERE id = ? FOR UPDATE', [$id]) ?? fail('Data tidak ditemukan.', 404);
        move_order_stock($order, array_map(fn ($used) => -$used, order_usage($id)), 'dihapus');
        // Ingat nomornya supaya tidak dipakai lagi oleh transaksi berikutnya.
        q("INSERT INTO settings (`key`, value) VALUES ('last_order_number', ?)
           ON DUPLICATE KEY UPDATE value = GREATEST(CAST(value AS UNSIGNED), VALUES(value) + 0)", [$order['number']]);
        $items = rows('SELECT * FROM order_items WHERE order_id = ? ORDER BY id', [$id]);
        log_activity("Struk #{$order['number']} dihapus: ".order_summary($order, $items).", kasir {$order['cashier_name']}, tanggal {$order['created_at']}");
        q('DELETE FROM orders WHERE id = ?', [$id]);
    });
    no_content();
}

/** Isi transaksi dalam satu baris untuk catatan aktivitas. */
function order_summary(array $o, array $items): string
{
    $list = array_map(fn ($i) => "{$i['qty']}× {$i['menu_name']}".($i['note'] ? " ({$i['note']})" : ''), $items);

    $cash = $o['cash_received'] === null ? '' : ' (diterima '.rupiah($o['cash_received']).')';

    return rupiah($o['total'])." {$o['payment_method']}$cash, ".implode(', ', $list).($o['customer_name'] ? ", pelanggan {$o['customer_name']}" : '');
}

/** Diskon untuk subtotal baru. Bila promonya sudah dihapus, diskon lama disesuaikan sebanding. */
function order_discount(array $order, int $subtotal): int
{
    if ($subtotal === $order['subtotal'] || $order['promo_code'] === null) {
        return $order['discount'];
    }
    $promo = row('SELECT * FROM promos WHERE code = ?', [$order['promo_code']]);
    if ($promo) {
        return promo_discount(['is_active' => 1] + $promo, $subtotal);
    }

    return $order['subtotal'] > 0 ? (int) round($order['discount'] * $subtotal / $order['subtotal']) : 0;
}

/** Bahan yang saat ini terpakai oleh sebuah transaksi, dari catatan stok: id bahan => jumlah. */
function order_usage(int $orderId): array
{
    $rows = rows('SELECT ingredient_id, -SUM(qty_change) AS used FROM stock_movements WHERE order_id = ? GROUP BY ingredient_id', [$orderId]);

    return array_map('floatval', array_column($rows, 'used', 'ingredient_id'));
}

/** Potong (positif) atau kembalikan (negatif) bahan karena transaksi diubah/dihapus. */
function move_order_stock(array $order, array $need, string $action): void
{
    if (! $need) {
        return;
    }
    $used = order_usage($order['id']);
    foreach (rows('SELECT id, name, unit, stock FROM ingredients WHERE id IN ('.placeholders($need).') ORDER BY id FOR UPDATE', array_keys($need)) as $b) {
        // Resep bisa saja berubah sejak transaksi dibuat: jangan mengembalikan lebih dari yang terpakai.
        $amount = round(max($need[$b['id']], -max(0, $used[$b['id']] ?? 0)), 2);
        if ($amount == 0) {
            continue;
        }
        if ($amount > 0 && $b['stock'] + 1e-9 < $amount) {
            fail("Stok {$b['name']} tidak cukup (butuh tambahan ".num($amount)." {$b['unit']}, sisa ".num((float) $b['stock'])." {$b['unit']}).", 422, 'items');
        }
        $after = round($b['stock'] - $amount, 2);
        update('ingredients', $b['id'], ['stock' => $after, 'updated_at' => now()]);
        log_stock($b['id'], $amount > 0 ? 'sale' : 'cancel', -$amount, $after, "Struk #{$order['number']} $action", $order['id']);
    }
}

/** Hanya simpan pilihan yang memang tersedia di menu. */
function clean_options(array $o, array $item): array
{
    $out = [];
    if ($o['temp'] !== 'none') {
        $out['mood'] = $o['temp'] === 'both' ? ($item['mood'] ?? 'cold') : $o['temp'];
    }
    if ($o['size']) {
        $out['size'] = $item['size'] ?? 'M';
    }
    if ($o['sugar']) {
        $out['sugar'] = $item['sugar'] ?? 50;
    }
    if ($o['ice'] && ($out['mood'] ?? 'cold') !== 'hot') {
        $out['ice'] = $item['ice'] ?? 50;
    }

    return $out;
}

/** Tambahkan 'items' ke setiap pesanan. */
function with_items(array $orders): array
{
    if (! $orders) {
        return [];
    }
    $byOrder = [];
    $ids = array_column($orders, 'id');
    foreach (rows('SELECT * FROM order_items WHERE order_id IN ('.placeholders($ids).') ORDER BY id', $ids) as $it) {
        $byOrder[$it['order_id']][] = $it;
    }

    return array_map(fn ($o) => $o + ['items' => $byOrder[$o['id']] ?? []], $orders);
}

function order_json(array $o): array
{
    $super = has_role('superadmin'); // HPP tidak dikirim ke kasir dan admin

    return ($super ? ['hpp' => (float) $o['hpp']] : []) + [
        'id' => $o['id'],
        'number' => $o['number'],
        'created_at' => iso($o['created_at']),
        'cashier_name' => $o['cashier_name'],
        'customer_name' => $o['customer_name'],
        'payment_method' => $o['payment_method'],
        'promo_code' => $o['promo_code'],
        'subtotal' => $o['subtotal'],
        'discount' => $o['discount'],
        'tax_rate' => (float) $o['tax_rate'],
        'tax' => $o['tax'],
        'total' => $o['total'],
        'cash_received' => $o['cash_received'],
        'change' => $o['change_amount'],
        'item_count' => array_sum(array_column($o['items'], 'qty')),
        'items' => array_map(function ($it) use ($super) {
            $options = $it['options'] === null ? null : json_decode($it['options'], true);

            return ($super ? ['unit_hpp' => (float) $it['unit_hpp']] : []) + [
                'id' => $it['id'],
                'menu_id' => $it['menu_id'],
                'menu_name' => $it['menu_name'],
                'options' => $options,
                'options_label' => options_label($options ?? []),
                'note' => $it['note'],
                'qty' => $it['qty'],
                'unit_price' => $it['unit_price'],
                'subtotal' => $it['subtotal'],
            ];
        }, $o['items']),
    ];
}

/** Teks pilihan untuk struk, mis. "Dingin · M · Gula 50% · Es 50%". */
function options_label(array $o): string
{
    return implode(' · ', array_filter([
        isset($o['mood']) ? ($o['mood'] === 'hot' ? 'Panas' : 'Dingin') : null,
        $o['size'] ?? null,
        isset($o['sugar']) ? "Gula {$o['sugar']}%" : null,
        isset($o['ice']) ? "Es {$o['ice']}%" : null,
    ]));
}
