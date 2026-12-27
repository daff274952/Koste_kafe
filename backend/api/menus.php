<?php
declare(strict_types=1);

const FOLDER_FOTO = __DIR__.'/../uploads/';

function menus_index(): void
{
    json(array_map('menu_json', array_values(load_menus())));
}

function menus_store(): void
{
    [$menu, $recipe, $recipeHot] = menu_input();
    $id = transaction(function () use ($menu, $recipe, $recipeHot) {
        $sort = (int) value('SELECT MAX(sort) FROM menus') + 1;
        $id = insert('menus', $menu + ['sort' => $sort, 'created_at' => now(), 'updated_at' => now()]);
        save_recipe($id, $recipe, $recipeHot);
        log_activity("Menu {$menu['name']} ditambahkan, harga ".rupiah($menu['price']));

        return $id;
    });
    json(menu_json(load_menus([$id])[$id]), 201);
}

function menus_update(int $id): void
{
    find_or_fail('menus', $id);
    [$menu, $recipe, $recipeHot] = menu_input($id);
    $old = load_menus([$id])[$id];
    transaction(function () use ($id, $menu, $recipe, $recipeHot, $old) {
        update('menus', $id, $menu + ['updated_at' => now()]);
        save_recipe($id, $recipe, $recipeHot);
        if ($c = changes(menu_summary($old), menu_summary(load_menus([$id])[$id]), ['name' => 'nama', 'price' => 'harga', 'hot' => 'harga panas', 's' => 'selisih S', 'l' => 'selisih L', 'active' => 'aktif', 'recipe' => 'resep', 'recipe_hot' => 'resep panas'])) {
            log_activity("Menu {$old['name']} diubah: $c");
        }
    });
    json(menu_json(load_menus([$id])[$id]));
}

/** Nilai menu yang dicatat di catatan aktivitas. */
function menu_summary(array $m): array
{
    $names = array_column(rows('SELECT id, name FROM ingredients'), 'name', 'id');
    $recipe = fn (array $list) => implode(' + ', array_map(fn ($r) => $names[$r['ingredient_id']].' '.num($r['qty']), $list));
    $o = $m['options'];

    return [
        'name' => $m['name'],
        'price' => rupiah($m['price']),
        'hot' => $o['price_hot'] === null ? null : rupiah($o['price_hot']),
        's' => $o['size'] ? num($o['size_s']) : null,
        'l' => $o['size'] ? num($o['size_l']) : null,
        'active' => (bool) $m['is_active'],
        'recipe' => $recipe($m['recipe']),
        'recipe_hot' => $recipe($m['recipe_hot']),
    ];
}

function menus_destroy(int $id): void
{
    $menu = find_or_fail('menus', $id);
    q('DELETE FROM menus WHERE id = ?', [$id]);
    log_activity("Menu {$menu['name']} dihapus, harga ".rupiah($menu['price']));
    delete_photo($menu['image_path']);
    no_content();
}

/** Unggah / ganti foto menu (multipart, kolom "image"). */
function menus_upload_image(int $id): void
{
    $menu = find_or_fail('menus', $id);
    $f = $_FILES['image'] ?? null;
    if (! $f || is_array($f['error']) || $f['error'] === UPLOAD_ERR_NO_FILE) {
        fail('Pilih foto dulu.', 422, 'image');
    }
    if (in_array($f['error'], [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true) || $f['size'] > 4 * 1024 * 1024) {
        fail('Ukuran foto maksimal 4 MB.', 422, 'image');
    }
    if ($f['error'] !== UPLOAD_ERR_OK) {
        fail('Foto gagal diunggah.', 422, 'image');
    }
    // Jenis file dilihat dari isinya, bukan dari nama yang dikirim browser.
    $ext = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'][mime_content_type($f['tmp_name'])] ?? null;
    if (! $ext || ! getimagesize($f['tmp_name'])) {
        fail('Foto harus JPG, PNG, atau WebP.', 422, 'image');
    }

    $path = 'menus/'.bin2hex(random_bytes(16)).'.'.$ext;
    if (! is_dir(FOLDER_FOTO.'menus')) {
        mkdir(FOLDER_FOTO.'menus', 0775, true);
    }
    if (! move_uploaded_file($f['tmp_name'], FOLDER_FOTO.$path)) {
        fail('Foto gagal disimpan di server.', 500);
    }
    update('menus', $id, ['image_path' => $path, 'updated_at' => now()]);
    log_activity("Foto menu {$menu['name']} diganti");
    delete_photo($menu['image_path']);
    json(menu_json(load_menus([$id])[$id]));
}

function menus_delete_image(int $id): void
{
    $menu = find_or_fail('menus', $id);
    update('menus', $id, ['image_path' => null, 'updated_at' => now()]);
    log_activity("Foto menu {$menu['name']} dihapus");
    delete_photo($menu['image_path']);
    json(menu_json(load_menus([$id])[$id]));
}

function delete_photo(?string $path): void
{
    if ($path && is_file(FOLDER_FOTO.$path)) {
        unlink(FOLDER_FOTO.$path);
    }
}

/** Ganti semua resep menu. Kedua resep berbentuk id bahan => jumlah. */
function save_recipe(int $menuId, array $recipe, array $recipeHot): void
{
    q('DELETE FROM menu_ingredient WHERE menu_id = ?', [$menuId]);
    foreach ([$recipe, $recipeHot] as $forHot => $list) {
        foreach ($list as $ingredientId => $qty) {
            insert('menu_ingredient', ['menu_id' => $menuId, 'ingredient_id' => $ingredientId, 'qty' => $qty, 'for_hot' => $forHot]);
        }
    }
}

/** Baca satu resep dari data masukan: id bahan => jumlah. */
function recipe_input(Validator $v, mixed $list, string $key, string $label): array
{
    if (! is_array($list) || ! $list) {
        $v->error($key, "Isi minimal 1 bahan pada $label.");

        return [];
    }
    $recipe = [];
    foreach ($list as $i => $r) {
        $r = new Validator(is_array($r) ? $r : []);
        $ing = $r->int('ingredient_id', 'Bahan resep', min: 1);
        $qty = $r->number('qty', 'Jumlah bahan', min: 0.01);
        $r->check();
        if (isset($recipe[$ing])) {
            $v->error("$key.$i.ingredient_id", "Bahan yang sama tercantum dua kali di $label.");
        }
        $recipe[$ing] = round($qty, 2);
    }
    if (value('SELECT COUNT(*) FROM ingredients WHERE id IN ('.placeholders($recipe).')', array_keys($recipe)) != count($recipe)) {
        $v->error($key, "Ada bahan pada $label yang tidak ditemukan.");
    }

    return $recipe;
}

/** @return array{0: array, 1: array<int, float>, 2: array<int, float>} data menu, resep utama, resep panas */
function menu_input(?int $id = null): array
{
    $body = body();
    $v = new Validator($body);
    $menu = [
        'name' => $v->text('name', 'Nama menu', 60),
        'category_id' => $v->int('category_id', 'Kategori', min: 1),
        'description' => $v->text('description', 'Deskripsi', 120, false),
        'price' => $v->int('price', 'Harga', min: 1),
        'art_type' => $v->choice('art_type', 'Jenis tampilan', JENIS_GAMBAR),
        'color' => $v->color('color', 'Warna'),
        'min_portions' => $v->int('min_portions', 'Batas porsi menipis', false) ?? 5,
        'is_active' => $v->bool('is_active', 'Status aktif', false) ?? true,
    ];
    $v->unique('menus', 'name', $menu['name'], 'Nama menu sudah ada.', $id);
    if ($menu['category_id'] !== null && ! value('SELECT 1 FROM categories WHERE id = ?', [$menu['category_id']])) {
        $v->error('category_id', 'Kategori tidak ditemukan. Muat ulang halaman.');
    }

    $o = new Validator($v->list('options', 'Pilihan menu'));
    $options = [
        'temp' => $o->choice('temp', 'Pilihan suhu', ['both', 'hot', 'cold', 'none']),
        'size' => $o->bool('size', 'Pilihan ukuran'),
        'sugar' => $o->bool('sugar', 'Pilihan gula'),
        'ice' => $o->bool('ice', 'Pilihan es'),
        'size_s' => $o->int('size_s', 'Selisih harga S', false, -999999999),
        'size_l' => $o->int('size_l', 'Selisih harga L', false, -999999999),
        'price_hot' => $o->int('price_hot', 'Harga panas', false, 1),
    ];

    // Menu yang bisa panas dan dingin punya dua resep; menu lain cukup satu.
    $both = $options['temp'] === 'both';
    $recipe = recipe_input($v, $body['recipe'] ?? null, 'recipe', $both ? 'resep dingin' : 'resep');
    $recipeHot = $both ? recipe_input($v, $body['recipe_hot'] ?? null, 'recipe_hot', 'resep panas') : [];
    $v->check();
    $o->check();

    $menu['options'] = json_encode(menu_options($options));

    return [$menu, $recipe, $recipeHot];
}
