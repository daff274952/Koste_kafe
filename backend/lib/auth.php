<?php
// Login memakai token: browser menyimpan token asli, database hanya menyimpan hash-nya.
declare(strict_types=1);

const MAX_LOGIN_GAGAL = 10; // per menit per alamat IP

function current_user(): ?array
{
    static $user = false;
    if ($user === false) {
        $token = bearer_token();
        $user = $token === null ? null : row(
            'SELECT u.id, u.name, u.email, u.role FROM api_tokens t JOIN users u ON u.id = t.user_id WHERE t.token_hash = ?',
            [hash('sha256', $token)]
        );
    }

    return $user;
}

function bearer_token(): ?string
{
    $h = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';

    return preg_match('/^Bearer\s+(\S+)$/i', $h, $m) ? $m[1] : null;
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
