<?php
declare(strict_types=1);

const SETELAN_BAWAAN = [
    'cafe_name' => 'Kafe K',
    'address' => 'Jl. Contoh No. 12',
    'tax_rate' => '10',
    'receipt_footer' => 'Terima kasih, sampai jumpa lagi!',
];

function all_settings(): array
{
    $saved = array_column(rows('SELECT `key`, value FROM settings'), 'value', 'key');
    $s = array_merge(SETELAN_BAWAAN, array_intersect_key($saved, SETELAN_BAWAAN));
    $s['tax_rate'] = (float) $s['tax_rate'];

    return $s;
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
    ];
    $v->check();
    transaction(function () use ($data) {
        foreach ($data as $key => $value) {
            q('INSERT INTO settings (`key`, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)', [$key, (string) $value]);
        }
    });
    json(all_settings());
}
