<?php
// Perhitungan menu: harga per ukuran, HPP, dan porsi dari stok bahan.
declare(strict_types=1);

const JENIS_GAMBAR = ['frappe', 'latte', 'cup', 'juice', 'fries', 'crois', 'bowl', 'cake'];
const FAKTOR_UKURAN = ['S' => 0.75, 'M' => 1.0, 'L' => 1.25]; // pemakaian bahan dibanding ukuran M

/**
 * Menu beserta pilihan dan resepnya. 'recipe' = resep utama (dingin, atau satu-satunya resep);
 * 'recipe_hot' = resep panas, hanya terisi untuk menu yang bisa panas dan dingin. $ids null = semua menu. Hasil dikunci dengan id menu.
 */
function load_menus(?array $ids = null): array
{
    if ($ids === []) {
        return [];
    }
    $where = $ids === null ? '' : ' WHERE %s IN ('.placeholders($ids).')';
    $params = $ids === null ? [] : array_values($ids);

    $menus = [];
    foreach (rows('SELECT m.*, c.name AS category_name FROM menus m JOIN categories c ON c.id = m.category_id'.sprintf($where, 'm.id').' ORDER BY c.sort, c.id, m.sort, m.id', $params) as $m) {
        $m['options'] = menu_options(json_decode($m['options'] ?? '[]', true) ?: []);
        $m['recipe'] = $m['recipe_hot'] = [];
        $menus[$m['id']] = $m;
    }
    $recipe = rows(
        'SELECT mi.menu_id, mi.qty, mi.for_hot, i.id, i.name, i.stock, i.purchase_price, i.purchase_qty
         FROM menu_ingredient mi JOIN ingredients i ON i.id = mi.ingredient_id'.sprintf($where, 'mi.menu_id').' ORDER BY mi.id',
        $params
    );
    foreach ($recipe as $r) {
        $menus[$r['menu_id']][$r['for_hot'] ? 'recipe_hot' : 'recipe'][] = [
            'ingredient_id' => $r['id'],
            'qty' => (float) $r['qty'],
            'stock' => (float) $r['stock'],
            'unit_cost' => unit_cost($r),
        ];
    }

    return $menus;
}

function menu_options(array $o): array
{
    $temp = in_array($o['temp'] ?? null, ['both', 'hot', 'cold', 'none'], true) ? $o['temp'] : 'none';

    return [
        'temp' => $temp,
        'size' => (bool) ($o['size'] ?? false),
        'sugar' => (bool) ($o['sugar'] ?? false),
        'ice' => (bool) ($o['ice'] ?? false) && $temp !== 'hot',
        'size_s' => (int) ($o['size_s'] ?? -3000),
        'size_l' => (int) ($o['size_l'] ?? 5000),
        // Harga panas untuk menu panas & dingin; null = sama dengan harga utama.
        'price_hot' => $temp === 'both' && isset($o['price_hot']) ? (int) $o['price_hot'] : null,
    ];
}

/** Harga pokok per satuan (Rp per g / ml / pcs). */
function unit_cost(array $ing): float
{
    return $ing['purchase_price'] > 0 && $ing['purchase_qty'] > 0
        ? $ing['purchase_price'] / $ing['purchase_qty']
        : 0.0;
}

/** Resep sesuai suhu yang dipesan. */
function recipe_for(array $menu, ?string $mood): array
{
    return $mood === 'hot' && $menu['recipe_hot'] ? $menu['recipe_hot'] : $menu['recipe'];
}

function size_factor(array $menu, ?string $size): float
{
    return $menu['options']['size'] ? FAKTOR_UKURAN[$size ?? 'M'] : 1.0;
}

function price_for(array $menu, ?string $size, ?string $mood = null): int
{
    $price = $mood === 'hot' ? $menu['options']['price_hot'] ?? $menu['price'] : $menu['price'];
    $add = ! $menu['options']['size'] ? 0 : match ($size) {
        'S' => $menu['options']['size_s'],
        'L' => $menu['options']['size_l'],
        default => 0,
    };

    return max(0, $price + $add);
}

/** HPP satu porsi. */
function hpp_for(array $menu, ?string $size = 'M', ?string $mood = null): float
{
    $sum = 0.0;
    foreach (recipe_for($menu, $mood) as $r) {
        $sum += $r['qty'] * $r['unit_cost'] * size_factor($menu, $size);
    }

    return $sum;
}

/** Porsi ukuran M yang masih bisa dibuat dari stok bahan. Bila resep panas dan dingin beda, dipakai yang terbanyak. */
function portions(array $menu): int
{
    $count = function (array $recipe) {
        $n = array_map(fn ($r) => $r['qty'] > 0 ? (int) floor($r['stock'] / $r['qty'] + 1e-9) : PHP_INT_MAX, $recipe);

        return $n ? max(0, min($n)) : 0;
    };

    return max($count($menu['recipe']), $count($menu['recipe_hot']));
}

function cost_missing(array $recipe): bool
{
    foreach ($recipe as $r) {
        if ($r['unit_cost'] <= 0) {
            return true;
        }
    }

    return false;
}

function menu_json(array $m): array
{
    $recipe = fn (array $list) => array_map(fn ($r) => ['ingredient_id' => $r['ingredient_id'], 'qty' => $r['qty']], $list);

    return [
        'id' => $m['id'],
        'name' => $m['name'],
        'category_id' => $m['category_id'],
        'category_name' => $m['category_name'],
        'description' => $m['description'],
        'price' => $m['price'],
        'art_type' => $m['art_type'],
        'color' => $m['color'],
        'image_url' => $m['image_path'] ? base_url().'/uploads/'.$m['image_path'] : null,
        'options' => $m['options'],
        'min_portions' => $m['min_portions'],
        'is_active' => (bool) $m['is_active'],
        'sort' => $m['sort'],
        'recipe' => $recipe($m['recipe']),
        'recipe_hot' => $recipe($m['recipe_hot']),
        'portions' => portions($m),
    ] + (has_role('superadmin') ? [ // biaya bahan tidak dikirim ke kasir dan admin
        'hpp' => round(hpp_for($m), 2),
        'hpp_hot' => $m['recipe_hot'] ? round(hpp_for($m, 'M', 'hot'), 2) : null,
        'cost_missing' => cost_missing([...$m['recipe'], ...$m['recipe_hot']]),
    ] : []);
}
