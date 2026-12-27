<?php
declare(strict_types=1);

function auth_login(): void
{
    $v = new Validator(body());
    $email = $v->text('email', 'Email', 100);
    $password = $v->text('password', 'Kata sandi', 200);
    if ($email !== null && ! filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $v->error('email', 'Format email tidak valid.');
    }
    $v->check();

    check_attempts($email);

    $user = row('SELECT * FROM users WHERE email = ?', [$email]);
    if (! password_verify($password, $user['password'] ?? HASH_PALSU) || ! $user) {
        record_failure($email);
        fail('Email atau kata sandi salah.', 422, 'email');
    }

    if (password_needs_rehash($user['password'], PASSWORD_DEFAULT)) {
        update('users', $user['id'], ['password' => password_hash($password, PASSWORD_DEFAULT)]);
    }
    q('DELETE FROM api_tokens WHERE created_at <= ?', [date('Y-m-d H:i:s', time() - UMUR_LOGIN)]);
    $token = bin2hex(random_bytes(32));
    insert('api_tokens', ['user_id' => $user['id'], 'token_hash' => hash('sha256', $token), 'created_at' => now()]);
    json(['token' => $token, 'user' => user_json($user)]);
}

function auth_me(): void
{
    json(user_json(current_user()));
}

function auth_logout(): void
{
    q('DELETE FROM api_tokens WHERE token_hash = ?', [hash('sha256', bearer_token())]);
    json(['message' => 'Berhasil keluar.']);
}

/** Ganti kata sandi sendiri. Perangkat lain yang masih masuk dengan akun ini dikeluarkan. */
function auth_password(): void
{
    $me = current_user();
    $v = new Validator(body());
    $current = $v->text('current_password', 'Kata sandi sekarang', 200);
    $password = new_password($v);
    $v->check();
    check_attempts($me['email']);
    if (! password_verify($current, value('SELECT password FROM users WHERE id = ?', [$me['id']]))) {
        record_failure($me['email']);
        fail('Kata sandi sekarang salah.', 422, 'current_password');
    }
    transaction(function () use ($me, $password) {
        update('users', $me['id'], ['password' => password_hash($password, PASSWORD_DEFAULT), 'updated_at' => now()]);
        q('DELETE FROM api_tokens WHERE user_id = ? AND token_hash <> ?', [$me['id'], hash('sha256', bearer_token())]);
        log_activity('Mengganti kata sandinya sendiri');
    });
    no_content();
}

function user_json(array $u): array
{
    return ['id' => $u['id'], 'name' => $u['name'], 'email' => $u['email'], 'role' => $u['role']];
}
