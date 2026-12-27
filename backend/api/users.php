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
        'password' => $v->text('password', 'Kata sandi', 72),
        'role' => $v->choice('role', 'Peran', PERAN),
    ];
    if ($data['email'] !== null && ! filter_var($data['email'], FILTER_VALIDATE_EMAIL)) {
        $v->error('email', 'Format email tidak valid.');
    }
    $v->unique('users', 'email', $data['email'], 'Email sudah dipakai.');
    if ($data['password'] !== null && $data['password'] !== '' && mb_strlen($data['password']) < 6) {
        $v->error('password', 'Kata sandi minimal 6 karakter.');
    }
    $v->check();

    $data['password'] = password_hash($data['password'], PASSWORD_DEFAULT);
    $id = insert('users', $data + ['created_at' => now(), 'updated_at' => now()]);
    json(user_json(find_or_fail('users', $id)), 201);
}

function users_destroy(int $id): void
{
    find_or_fail('users', $id);
    if ($id === current_user()['id']) {
        fail('Tidak bisa menghapus akun sendiri.');
    }
    q('DELETE FROM users WHERE id = ?', [$id]); // token login ikut terhapus
    no_content();
}
