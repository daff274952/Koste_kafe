<?php
declare(strict_types=1);

function users_index(): void
{
    json(rows('SELECT id, name, email, role FROM users ORDER BY id'));
}

function users_store(): void
{
    $v = new Validator(body());
    $data = [
        'name' => $v->text('name', 'Nama', 40),
        'email' => $v->text('email', 'Email', 100),
        'password' => new_password($v),
        'role' => $v->choice('role', 'Peran', PERAN),
    ];
    if ($data['email'] !== null && ! filter_var($data['email'], FILTER_VALIDATE_EMAIL)) {
        $v->error('email', 'Format email tidak valid.');
    }
    $v->unique('users', 'email', $data['email'], 'Email sudah dipakai.');
    $v->check();

    $data['password'] = password_hash($data['password'], PASSWORD_DEFAULT);
    $id = insert('users', $data + ['created_at' => now(), 'updated_at' => now()]);
    log_activity("Pengguna {$data['email']} ditambahkan sebagai {$data['role']}");
    json(user_json(find_or_fail('users', $id)), 201);
}

/** Atur ulang kata sandi pengguna lain. Semua perangkatnya dikeluarkan. */
function users_password(int $id): void
{
    $user = find_or_fail('users', $id);
    if ($id === current_user()['id']) {
        fail('Untuk akun sendiri, pakai Ganti kata sandi.');
    }
    $v = new Validator(body());
    $password = new_password($v);
    $v->check();
    transaction(function () use ($id, $user, $password) {
        update('users', $id, ['password' => password_hash($password, PASSWORD_DEFAULT), 'updated_at' => now()]);
        q('DELETE FROM api_tokens WHERE user_id = ?', [$id]);
        log_activity("Kata sandi {$user['email']} diatur ulang");
    });
    no_content();
}

function users_destroy(int $id): void
{
    $user = find_or_fail('users', $id);
    if ($id === current_user()['id']) {
        fail('Tidak bisa menghapus akun sendiri.');
    }
    q('DELETE FROM users WHERE id = ?', [$id]); // token login ikut terhapus
    log_activity("Pengguna {$user['email']} dihapus");
    no_content();
}
