<?php
declare(strict_types=1);

const SQL_KATEGORI = 'SELECT c.*, (SELECT COUNT(*) FROM menus m WHERE m.category_id = c.id) AS menu_count FROM categories c';

function categories_index(): void
{
    json(array_map('category_json', rows(SQL_KATEGORI.' ORDER BY c.sort, c.id')));
}

function categories_store(): void
{
    $data = category_input();
    $sort = (int) value('SELECT MAX(sort) FROM categories') + 1;
    $id = insert('categories', $data + ['sort' => $sort, 'created_at' => now(), 'updated_at' => now()]);
    log_activity("Kategori {$data['name']} ditambahkan");
    json(category_json(row(SQL_KATEGORI.' WHERE c.id = ?', [$id])), 201);
}

function categories_update(int $id): void
{
    $old = find_or_fail('categories', $id);
    $data = category_input($id);
    update('categories', $id, $data + ['updated_at' => now()]);
    if ($c = changes($old, $data, ['name' => 'nama', 'art_type' => 'gambar', 'color' => 'warna'])) {
        log_activity("Kategori {$old['name']} diubah: $c");
    }
    json(category_json(row(SQL_KATEGORI.' WHERE c.id = ?', [$id])));
}

function categories_destroy(int $id): void
{
    $category = find_or_fail('categories', $id);
    $count = value('SELECT COUNT(*) FROM menus WHERE category_id = ?', [$id]);
    if ($count) {
        fail("Kategori {$category['name']} masih berisi $count menu. Pindahkan atau hapus menunya dulu.");
    }
    q('DELETE FROM categories WHERE id = ?', [$id]);
    log_activity("Kategori {$category['name']} dihapus");
    no_content();
}

function category_input(?int $id = null): array
{
    $v = new Validator(body());
    $data = [
        'name' => $v->text('name', 'Nama kategori', 20),
        'art_type' => $v->choice('art_type', 'Gambar', JENIS_GAMBAR),
        'color' => $v->color('color', 'Warna'),
    ];
    $v->unique('categories', 'name', $data['name'], 'Nama kategori sudah ada.', $id);
    $v->check();

    return $data;
}

function category_json(array $c): array
{
    return [
        'id' => $c['id'],
        'name' => $c['name'],
        'art_type' => $c['art_type'],
        'color' => $c['color'],
        'sort' => $c['sort'],
        'menu_count' => $c['menu_count'],
    ];
}
