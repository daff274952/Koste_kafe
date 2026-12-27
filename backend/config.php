<?php
// Pengaturan aplikasi. Nilai database di bawah adalah bawaan XAMPP.
// Untuk server, tulis nilai yang berbeda di config.local.php; file itu menimpa nilai di sini.
$config = [
    'db' => [
        'host' => '127.0.0.1',
        'port' => 3306,
        'name' => getenv('KASIR_DB_NAME') ?: 'kasir_kafe',
        'user' => 'root',
        'pass' => '',
    ],
    'timezone' => 'Asia/Jakarta',

    // Alamat yang boleh memanggil API dari domain lain. '*' = semua (API memakai token, bukan cookie).
    'cors_origin' => '*',

    // true = tampilkan detail error di jawaban API. Biarkan false saat dipakai sungguhan.
    'debug' => false,
];

$local = __DIR__.'/config.local.php';

return is_file($local) ? array_replace_recursive($config, require $local) : $config;
