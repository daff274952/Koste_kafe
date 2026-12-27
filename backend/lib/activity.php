<?php
// Catatan aktivitas: hanya bertambah, tidak ada alamat API untuk mengubah atau menghapusnya.
declare(strict_types=1);

function log_activity(string $summary): void
{
    $u = current_user();
    insert('activity_logs', ['user_id' => $u['id'], 'user_name' => $u['name'], 'summary' => $summary, 'created_at' => now()]);
}

/** Daftar perubahan, mis. "harga Rp13.000 → Rp15.000". $labels: kolom => nama yang ditampilkan. */
function changes(array $before, array $after, array $labels): string
{
    $show = fn ($v) => match (true) {
        $v === null || $v === '' => 'kosong',
        is_bool($v) => $v ? 'ya' : 'tidak',
        default => (string) $v,
    };
    $out = [];
    foreach ($labels as $key => $label) {
        $a = $show($before[$key] ?? null);
        $b = $show($after[$key] ?? null);
        if ($a !== $b) {
            $out[] = "$label $a → $b";
        }
    }

    return implode(', ', $out);
}

function activities_index(): void
{
    $role = in_array($_GET['role'] ?? '', PERAN, true) ? $_GET['role'] : null;
    $rows = rows('SELECT a.*, u.role FROM activity_logs a LEFT JOIN users u ON u.id = a.user_id'.($role ? ' WHERE u.role = ?' : '').' ORDER BY a.id DESC LIMIT 100', $role ? [$role] : []);
    json(array_map(fn ($a) => ['id' => $a['id'], 'user' => $a['user_name'], 'role' => $a['role'], 'summary' => $a['summary'], 'created_at' => iso($a['created_at'])], $rows));
}
