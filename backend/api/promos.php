<?php
declare(strict_types=1);

function promos_index(): void
{
    json(array_map('promo_json', rows('SELECT * FROM promos ORDER BY id')));
}

function promos_store(): void
{
    $id = insert('promos', promo_input() + ['created_at' => now(), 'updated_at' => now()]);
    $promo = promo_json(find_or_fail('promos', $id));
    log_activity("Promo {$promo['code']} ditambahkan: {$promo['description']}");
    json($promo, 201);
}

function promos_update(int $id): void
{
    $old = promo_json(find_or_fail('promos', $id));
    update('promos', $id, promo_input($id) + ['updated_at' => now()]);
    $promo = promo_json(find_or_fail('promos', $id));
    if ($c = changes($old, $promo, ['code' => 'kode', 'description' => 'isi', 'is_active' => 'aktif'])) {
        log_activity("Promo {$old['code']} diubah: $c");
    }
    json($promo);
}

function promos_destroy(int $id): void
{
    $old = find_or_fail('promos', $id);
    q('DELETE FROM promos WHERE id = ?', [$id]);
    log_activity("Promo {$old['code']} dihapus");
    no_content();
}

function promo_input(?int $id = null): array
{
    $body = body();
    if (is_string($body['code'] ?? null)) {
        $body['code'] = strtoupper(preg_replace('/\s+/', '', $body['code']));
    }
    $v = new Validator($body);
    $code = $v->text('code', 'Kode promo', 100);
    if ($code !== null && ! preg_match('/^[A-Z0-9_-]{3,16}$/D', $code)) {
        $v->error('code', 'Kode 3–16 huruf/angka, tanpa spasi.');
    }
    $v->unique('promos', 'code', $code, 'Kode promo sudah ada.', $id);
    $type = $v->choice('type', 'Jenis promo', ['percent', 'amount']);
    $value = $v->number('value', 'Nilai diskon', min: 0.01);
    if ($type === 'percent' && $value > 100) {
        $v->error('value', 'Diskon persen maksimal 100%.');
    }
    $max = $v->int('max_discount', 'Maksimal diskon', false) ?? 0;
    $min = $v->int('min_order', 'Minimal belanja', false) ?? 0;
    $active = $v->bool('is_active', 'Status aktif');
    $v->check();

    return [
        'code' => $code,
        'type' => $type,
        'value' => $value,
        'max_discount' => $type === 'percent' ? $max : 0,
        'min_order' => $min,
        'is_active' => $active,
    ];
}

function promo_discount(array $p, int $subtotal): int
{
    if (! $p['is_active'] || $subtotal < $p['min_order']) {
        return 0;
    }
    $discount = (float) $p['value'];
    if ($p['type'] === 'percent') {
        $discount = $subtotal * $discount / 100;
        if ($p['max_discount'] > 0) {
            $discount = min($discount, $p['max_discount']);
        }
    }

    return (int) round(min($discount, $subtotal));
}

function promo_json(array $p): array
{
    $rp = fn ($n) => 'Rp'.number_format((float) $n, 0, ',', '.');
    $text = $p['type'] === 'percent'
        ? 'Diskon '.num((float) $p['value']).'%'.($p['max_discount'] > 0 ? ', maks. '.$rp($p['max_discount']) : '')
        : 'Potongan '.$rp($p['value']);

    return [
        'id' => $p['id'],
        'code' => $p['code'],
        'type' => $p['type'],
        'value' => (float) $p['value'],
        'max_discount' => $p['max_discount'],
        'min_order' => $p['min_order'],
        'is_active' => (bool) $p['is_active'],
        'description' => $text.($p['min_order'] > 0 ? ' untuk belanja min. '.$rp($p['min_order']) : ' untuk semua pesanan'),
    ];
}
