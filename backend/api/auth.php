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

    $ip = $_SERVER['REMOTE_ADDR'] ?? '';
    q('DELETE FROM login_attempts WHERE created_at < ?', [date('Y-m-d H:i:s', time() - 60)]);
    if (value('SELECT COUNT(*) FROM login_attempts WHERE ip = ?', [$ip]) >= MAX_LOGIN_GAGAL) {
        fail('Terlalu banyak percobaan. Tunggu 1 menit lalu coba lagi.', 429);
    }

    $user = row('SELECT * FROM users WHERE email = ?', [$email]);
    if (! $user || ! password_verify($password, $user['password'])) {
        insert('login_attempts', ['ip' => $ip, 'created_at' => now()]);
        fail('Email atau kata sandi salah.', 422, 'email');
    }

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

function user_json(array $u): array
{
    return ['id' => $u['id'], 'name' => $u['name'], 'email' => $u['email'], 'role' => $u['role']];
}
