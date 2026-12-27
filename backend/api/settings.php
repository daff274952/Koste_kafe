<?php
declare(strict_types=1);

const SETELAN_BAWAAN = [
    'cafe_name' => 'Koste Cafe',
    'address' => '',
    'tax_rate' => '10',
    'receipt_footer' => 'Terima kasih, sampai jumpa lagi!',
    // Halaman profil
    'about' => 'Koste Cafe adalah tempat ngopi yang santai dan hangat, senyaman di rumah sendiri. Datang sendiri atau bareng teman, pilih minuman kesukaanmu, dan nikmati suasananya.',
    'hours' => '',
    'whatsapp' => '',
    'instagram' => '',
];
// Nilai contoh dari versi lama; dianggap belum diisi supaya tidak tampil di halaman profil.
const SETELAN_CONTOH_LAMA = ['cafe_name' => 'Kafe K', 'address' => 'Jl. Contoh No. 12'];

function all_settings(): array
{
    $saved = array_column(rows('SELECT `key`, value FROM settings'), 'value', 'key');
    $s = array_merge(SETELAN_BAWAAN, array_diff_assoc(array_intersect_key($saved, SETELAN_BAWAAN), SETELAN_CONTOH_LAMA));
    $s['tax_rate'] = (float) $s['tax_rate'];

    return $s;
}

/** Data untuk pengunjung tanpa login. Jangan tambahkan resep, stok, atau HPP di sini. */
function profile_show(): void
{
    $menus = array_filter(load_menus(), fn ($m) => (bool) $m['is_active']);
    json(array_intersect_key(all_settings(), array_flip(['cafe_name', 'address', 'about', 'hours', 'whatsapp', 'instagram'])) + [
        'menus' => array_values(array_map(fn ($m) => [
            'id' => $m['id'],
            'name' => $m['name'],
            'description' => $m['description'],
            'category_name' => $m['category_name'],
            'price' => $m['price'],
            'price_hot' => $m['options']['price_hot'],
            'image_url' => $m['image_path'] ? base_url().'/uploads/'.$m['image_path'] : null,
        ], $menus)),
    ]);
}

function settings_show(): void
{
    json(all_settings());
}

function settings_update(): void
{
    $v = new Validator(body());
    $data = [
        'cafe_name' => $v->text('cafe_name', 'Nama kafe', 40),
        'address' => $v->text('address', 'Alamat', 100, false),
        'tax_rate' => $v->number('tax_rate', 'Pajak', max: 30),
        'receipt_footer' => $v->text('receipt_footer', 'Catatan struk', 100, false),
        'about' => $v->text('about', 'Tentang kafe', 600, false),
        'hours' => $v->text('hours', 'Jam buka', 100, false),
        'whatsapp' => $v->text('whatsapp', 'WhatsApp', 20, false),
        'instagram' => $v->text('instagram', 'Instagram', 31, false),
    ];
    $v->check();
    $old = all_settings();
    transaction(function () use ($data, $old) {
        foreach ($data as $key => $value) {
            q('INSERT INTO settings (`key`, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)', [$key, (string) $value]);
        }
        if ($c = changes($old, all_settings(), ['cafe_name' => 'nama', 'address' => 'alamat', 'tax_rate' => 'pajak', 'receipt_footer' => 'catatan struk', 'about' => 'tentang', 'hours' => 'jam buka', 'whatsapp' => 'WhatsApp', 'instagram' => 'Instagram'])) {
            log_activity("Setelan diubah: $c");
        }
    });
    json(all_settings());
}
