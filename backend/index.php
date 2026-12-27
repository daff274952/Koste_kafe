<?php
// Pintu masuk semua permintaan /api/*. Daftar alamat ada di $routes di bawah.
declare(strict_types=1);

ini_set('display_errors', '0');
$config = require __DIR__.'/config.php';
date_default_timezone_set($config['timezone']);

foreach (['http', 'db', 'validator', 'auth', 'activity', 'menu'] as $f) {
    require __DIR__."/lib/$f.php";
}
foreach (['auth', 'categories', 'menus', 'ingredients', 'promos', 'orders', 'reports', 'settings', 'users'] as $f) {
    require __DIR__."/api/$f.php";
}

// [metode, pola alamat, fungsi, akses: umum | login (semua peran) | admin (admin ke atas) | superadmin]
$routes = [
    ['POST', '/login', 'auth_login', 'umum'],
    ['GET', '/profile', 'profile_show', 'umum'],
    ['GET', '/me', 'auth_me', 'login'],
    ['POST', '/logout', 'auth_logout', 'login'],

    ['PUT', '/me/password', 'auth_password', 'login'],

    ['GET', '/categories', 'categories_index', 'login'],
    ['POST', '/categories', 'categories_store', 'admin'],
    ['PUT', '/categories/{id}', 'categories_update', 'admin'],
    ['DELETE', '/categories/{id}', 'categories_destroy', 'admin'],

    ['GET', '/menus', 'menus_index', 'login'],
    ['POST', '/menus', 'menus_store', 'admin'],
    ['PUT', '/menus/{id}', 'menus_update', 'admin'],
    ['DELETE', '/menus/{id}', 'menus_destroy', 'admin'],
    ['POST', '/menus/{id}/image', 'menus_upload_image', 'admin'],
    ['DELETE', '/menus/{id}/image', 'menus_delete_image', 'admin'],

    ['GET', '/ingredients', 'ingredients_index', 'login'],
    ['POST', '/ingredients', 'ingredients_store', 'superadmin'],
    ['PUT', '/ingredients/{id}', 'ingredients_update', 'superadmin'],
    ['DELETE', '/ingredients/{id}', 'ingredients_destroy', 'superadmin'],
    ['POST', '/ingredients/{id}/adjust', 'ingredients_adjust', 'admin'],
    ['GET', '/ingredients/{id}/movements', 'ingredients_movements', 'superadmin'],

    ['GET', '/promos', 'promos_index', 'login'],
    ['POST', '/promos', 'promos_store', 'superadmin'],
    ['PUT', '/promos/{id}', 'promos_update', 'superadmin'],
    ['DELETE', '/promos/{id}', 'promos_destroy', 'superadmin'],

    ['GET', '/orders', 'orders_index', 'login'],
    ['POST', '/orders', 'orders_store', 'login'],
    ['GET', '/orders/{id}', 'orders_show', 'login'],
    ['PUT', '/orders/{id}', 'orders_update', 'login'],
    ['DELETE', '/orders/{id}', 'orders_destroy', 'admin'],

    ['GET', '/reports', 'reports_index', 'superadmin'],
    ['GET', '/reports/orders', 'reports_orders', 'superadmin'],
    ['GET', '/settings', 'settings_show', 'login'],
    ['PUT', '/settings', 'settings_update', 'superadmin'],

    ['GET', '/users', 'users_index', 'superadmin'],
    ['POST', '/users', 'users_store', 'superadmin'],
    ['PUT', '/users/{id}/password', 'users_password', 'superadmin'],
    ['DELETE', '/users/{id}', 'users_destroy', 'superadmin'],
    ['GET', '/activities', 'activities_index', 'superadmin'],
];

header('Access-Control-Allow-Origin: '.$config['cors_origin']);
header('Cache-Control: no-store');
header_remove('X-Powered-By');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE');
    header('Access-Control-Allow-Headers: Authorization, Content-Type, Accept');
    http_response_code(204);
    exit;
}

try {
    $path = request_path();
    $known = false;
    foreach ($routes as [$method, $pattern, $handler, $access]) {
        if (! preg_match('#^'.str_replace('{id}', '(\d{1,18})', $pattern).'$#', $path, $m)) {
            continue;
        }
        $known = true;
        if ($method !== $_SERVER['REQUEST_METHOD']) {
            continue;
        }
        if ($access !== 'umum') {
            require_login();
        }
        if ($access === 'admin' || $access === 'superadmin') {
            require_role($access);
        }
        $handler(...array_map('intval', array_slice($m, 1)));
        exit;
    }
    fail($known ? 'Metode tidak didukung.' : 'Alamat tidak ditemukan.', $known ? 405 : 404);
} catch (ApiError $e) {
    json(array_filter(['message' => $e->getMessage(), 'errors' => $e->errors]), $e->status);
} catch (Throwable $e) {
    error_log('[kasir-kafe] '.$e);
    json(['message' => $config['debug'] ? $e->getMessage() : 'Terjadi kesalahan di server.'], 500);
}
