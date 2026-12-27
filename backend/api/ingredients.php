<?php
declare(strict_types=1);

const SQL_BAHAN = 'SELECT i.*, (SELECT COUNT(DISTINCT mi.menu_id) FROM menu_ingredient mi WHERE mi.ingredient_id = i.id) AS used_in FROM ingredients i';

function ingredients_index(): void
{
    json(array_map('ingredient_json', rows(SQL_BAHAN.' ORDER BY i.sort, i.id')));
}

function ingredients_store(): void
{
    $data = ingredient_input();
    $id = transaction(function () use ($data) {
        $sort = (int) value('SELECT MAX(sort) FROM ingredients') + 1;
        $id = insert('ingredients', $data + ['sort' => $sort, 'created_at' => now(), 'updated_at' => now()]);
        if ($data['stock'] > 0) {
            log_stock($id, 'restock', $data['stock'], $data['stock'], 'Stok awal');
        }

        return $id;
    });
    json(ingredient_by_id($id), 201);
}

function ingredients_update(int $id): void
{
    $old = find_or_fail('ingredients', $id);
    $data = ingredient_input($id);
    transaction(function () use ($id, $data, $old) {
        $before = (float) value('SELECT stock FROM ingredients WHERE id = ? FOR UPDATE', [$id]);
        update('ingredients', $id, $data + ['updated_at' => now()]);
        $diff = round($data['stock'] - $before, 2);
        if ($diff != 0) {
            log_stock($id, 'adjust', $diff, $data['stock'], 'Diubah lewat formulir');
            log_activity("Stok {$old['name']} ".($diff > 0 ? 'ditambah ' : 'dikurangi ').num(abs($diff))." {$data['unit']}, menjadi ".num($data['stock'])." {$data['unit']}");
        }
        $numbers = fn ($i) => array_map(fn ($k) => num((float) $i[$k]), ['price' => 'purchase_price', 'qty' => 'purchase_qty', 'min' => 'min_stock']) + ['name' => $i['name'], 'unit' => $i['unit']];
        if ($c = changes($numbers($old), $numbers($data), ['name' => 'nama', 'unit' => 'satuan', 'price' => 'harga beli', 'qty' => 'jumlah beli', 'min' => 'batas menipis'])) {
            log_activity("Bahan {$old['name']} diubah: $c");
        }
    });
    json(ingredient_by_id($id));
}

function ingredients_destroy(int $id): void
{
    $old = find_or_fail('ingredients', $id);
    $used = array_column(rows('SELECT DISTINCT m.id, m.name FROM menus m JOIN menu_ingredient mi ON mi.menu_id = m.id WHERE mi.ingredient_id = ? ORDER BY m.id', [$id]), 'name');
    if ($used) {
        fail('Masih dipakai di resep '.implode(', ', $used).'. Hapus dari resep dulu.');
    }
    q('DELETE FROM ingredients WHERE id = ?', [$id]);
    log_activity("Bahan {$old['name']} dihapus (sisa stok ".num((float) $old['stock'])." {$old['unit']})");
    no_content();
}

/** Restok / koreksi: { "change": 500 } menambah atau mengurangi, { "stock": 1200 } menetapkan. Admin hanya boleh menambah. */
function ingredients_adjust(int $id): void
{
    $ing = find_or_fail('ingredients', $id);
    $v = new Validator(body());
    $change = $v->number('change', 'Perubahan stok', false, -999999999);
    $stock = $v->number('stock', 'Stok', false);
    $note = $v->text('note', 'Catatan', 100, false);
    $v->check();
    if ($change === null && $stock === null) {
        fail('Isi jumlah stok.', 422, 'change');
    }
    if (! has_role('superadmin') && ($stock !== null || $change <= 0)) {
        fail('Admin hanya bisa menambah stok. Koreksi stok dilakukan oleh super admin.', 403);
    }

    transaction(function () use ($id, $ing, $change, $stock, $note) {
        $now = (float) value('SELECT stock FROM ingredients WHERE id = ? FOR UPDATE', [$id]);
        $new = round(max(0, $stock ?? $now + $change), 2);
        $diff = round($new - $now, 2);
        if ($diff == 0) {
            return;
        }
        update('ingredients', $id, ['stock' => $new, 'updated_at' => now()]);
        log_stock($id, $diff > 0 ? 'restock' : 'adjust', $diff, $new, $note);
        log_activity("Stok {$ing['name']} ".($diff > 0 ? 'ditambah ' : 'dikurangi ').num(abs($diff))." {$ing['unit']}, menjadi ".num($new)." {$ing['unit']}");
    });
    json(ingredient_by_id($id));
}

function ingredients_movements(int $id): void
{
    find_or_fail('ingredients', $id);
    $list = rows('SELECT s.*, u.name AS user_name FROM stock_movements s LEFT JOIN users u ON u.id = s.user_id WHERE s.ingredient_id = ? ORDER BY s.id DESC LIMIT 50', [$id]);
    json(array_map(fn ($m) => [
        'id' => $m['id'],
        'type' => $m['type'],
        'change' => (float) $m['qty_change'],
        'stock_after' => (float) $m['stock_after'],
        'note' => $m['note'],
        'user' => $m['user_name'],
        'created_at' => iso($m['created_at']),
    ], $list));
}

function log_stock(int $ingredientId, string $type, float $change, float $after, ?string $note, ?int $orderId = null): void
{
    insert('stock_movements', [
        'ingredient_id' => $ingredientId,
        'type' => $type,
        'qty_change' => round($change, 2),
        'stock_after' => $after,
        'order_id' => $orderId,
        'user_id' => current_user()['id'],
        'note' => $note,
        'created_at' => now(),
        'updated_at' => now(),
    ]);
}

function ingredient_input(?int $id = null): array
{
    $v = new Validator(body());
    $data = [
        'name' => $v->text('name', 'Nama bahan', 40),
        'unit' => $v->choice('unit', 'Satuan', ['g', 'ml', 'pcs']),
        'stock' => round($v->number('stock', 'Stok') ?? 0, 2),
        'min_stock' => round($v->number('min_stock', 'Batas menipis', false) ?? 0, 2),
        'purchase_price' => round($v->number('purchase_price', 'Harga beli', false) ?? 0, 2),
        'purchase_qty' => round($v->number('purchase_qty', 'Jumlah beli', false) ?? 0, 2),
    ];
    $v->unique('ingredients', 'name', $data['name'], 'Nama bahan sudah ada.', $id);
    $v->check();

    return $data;
}

function ingredient_by_id(int $id): array
{
    return ingredient_json(row(SQL_BAHAN.' WHERE i.id = ?', [$id]));
}

function ingredient_json(array $i): array
{
    $stock = (float) $i['stock'];

    return [
        'id' => $i['id'],
        'name' => $i['name'],
        'unit' => $i['unit'],
        'stock' => $stock,
        'min_stock' => (float) $i['min_stock'],
        'level' => $stock <= 0 ? 'out' : ($stock <= $i['min_stock'] ? 'low' : 'ok'),
        'used_in' => $i['used_in'],
        'sort' => $i['sort'],
    ] + (has_role('superadmin') ? [ // harga beli tidak dikirim ke kasir dan admin
        'purchase_price' => (float) $i['purchase_price'],
        'purchase_qty' => (float) $i['purchase_qty'],
        'unit_cost' => round(unit_cost($i), 4),
    ] : []);
}
