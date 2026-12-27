<?php
// Login memakai token: browser menyimpan token asli, database hanya menyimpan hash-nya.
declare(strict_types=1);

const UMUR_LOGIN = 7 * 86400; // detik; setelah itu harus masuk lagi
const MAX_GAGAL_IP = 10; // per menit per alamat IP
const MAX_GAGAL_AKUN = 20; // per 15 menit per akun, dari alamat mana pun
const SANDI_UMUM = ['12345678', '123456789', '1234567890', '11111111', '00000000', 'password', 'password1', 'qwerty123', 'qwertyuiop', 'super123', 'admin123', 'kasir123', 'kasirkafe', 'kostecafe'];
// Hash acak untuk email yang tidak terdaftar, supaya lama jawabannya sama dengan email yang terdaftar.
const HASH_PALSU = '$2y$10$S6IiBZvUPBbjSef6jsdVyOuRUxX.Y29/3i4e4iTYWu8vJ9hrESj7e';

function current_user(): ?array
{
    static $user = false;
    if ($user === false) {
        $token = bearer_token();
        $user = $token === null ? null : row(
            'SELECT u.id, u.name, u.email, u.role FROM api_tokens t JOIN users u ON u.id = t.user_id WHERE t.token_hash = ? AND t.created_at > ?',
            [hash('sha256', $token), date('Y-m-d H:i:s', time() - UMUR_LOGIN)]
        );
    }

    return $user;
}

function bearer_token(): ?string
{
    $h = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';

    return preg_match('/^Bearer\s+(\S+)$/i', $h, $m) ? $m[1] : null;
}

function account_key(string $email): string
{
    return 'akun:'.substr(hash('sha256', strtolower($email)), 0, 32);
}

/** Tolak bila alamat IP atau akun ini terlalu sering salah kata sandi. */
function check_attempts(string $email): void
{
    q('DELETE FROM login_attempts WHERE created_at < ?', [date('Y-m-d H:i:s', time() - 900)]);
    $count = 'SELECT COUNT(*) FROM login_attempts WHERE ip = ? AND created_at >= ?';
    if (value($count, [$_SERVER['REMOTE_ADDR'] ?? '', date('Y-m-d H:i:s', time() - 60)]) >= MAX_GAGAL_IP) {
        fail('Terlalu banyak percobaan. Tunggu 1 menit lalu coba lagi.', 429);
    }
    if (value($count, [account_key($email), date('Y-m-d H:i:s', time() - 900)]) >= MAX_GAGAL_AKUN) {
        fail('Terlalu banyak percobaan untuk akun ini. Tunggu 15 menit lalu coba lagi.', 429);
    }
}

function record_failure(string $email): void
{
    foreach ([$_SERVER['REMOTE_ADDR'] ?? '', account_key($email)] as $key) {
        insert('login_attempts', ['ip' => $key, 'created_at' => now()]);
    }
}

/** Kata sandi baru: 8–72 karakter dan bukan yang mudah ditebak. */
function new_password(Validator $v): ?string
{
    $p = $v->text('password', 'Kata sandi', 72);
    if ($p === null || $p === '') {
        return null;
    }
    if (mb_strlen($p) < 8) {
        return $v->error('password', 'Kata sandi minimal 8 karakter.');
    }
    if (strlen($p) > 72 || str_contains($p, "\0")) {
        return $v->error('password', 'Kata sandi terlalu panjang atau berisi karakter yang tidak didukung.');
    }
    if (in_array(strtolower($p), SANDI_UMUM, true)) {
        return $v->error('password', 'Kata sandi ini terlalu mudah ditebak.');
    }

    return $p;
}

function require_login(): void
{
    current_user() ?? fail('Silakan masuk dulu.', 401);
}

const PERAN = ['kasir', 'admin', 'superadmin']; // urut dari akses paling sedikit

function has_role(string $min): bool
{
    return array_search(current_user()['role'], PERAN, true) >= array_search($min, PERAN, true);
}

function require_role(string $min): void
{
    if (! has_role($min)) {
        fail($min === 'superadmin' ? 'Hanya super admin yang boleh melakukan ini.' : 'Hanya admin yang boleh melakukan ini.', 403);
    }
}
