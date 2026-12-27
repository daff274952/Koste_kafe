<?php
// Akses MySQL lewat PDO. Semua nilai dari pengguna selalu dikirim sebagai parameter.
declare(strict_types=1);

function db(): PDO
{
    static $pdo = null;
    if ($pdo) {
        return $pdo;
    }
    global $config;
    $c = $config['db'];
    try {
        $pdo = new PDO(
            "mysql:host={$c['host']};port={$c['port']};dbname={$c['name']};charset=utf8mb4",
            $c['user'],
            $c['pass'],
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]
        );
    } catch (PDOException $e) {
        error_log('[kasir-kafe] '.$e->getMessage());
        fail('Tidak bisa terhubung ke database. Pastikan MySQL menyala dan database sudah diimpor.', 500);
    }
    $pdo->exec("SET time_zone = '".date('P')."', sql_mode = 'STRICT_TRANS_TABLES,NO_ENGINE_SUBSTITUTION'");

    return $pdo;
}

function q(string $sql, array $params = []): PDOStatement
{
    $st = db()->prepare($sql);
    $st->execute(array_map(fn ($v) => is_bool($v) ? (int) $v : $v, $params));

    return $st;
}

function rows(string $sql, array $params = []): array
{
    return q($sql, $params)->fetchAll();
}

function row(string $sql, array $params = []): ?array
{
    return q($sql, $params)->fetch() ?: null;
}

function value(string $sql, array $params = []): mixed
{
    $v = q($sql, $params)->fetchColumn();

    return $v === false ? null : $v;
}

/** Nama tabel dan kolom selalu berasal dari kode, bukan dari pengguna. */
function insert(string $table, array $data): int
{
    $cols = implode(', ', array_map(fn ($c) => "`$c`", array_keys($data)));
    q("INSERT INTO `$table` ($cols) VALUES (".placeholders($data).')', array_values($data));

    return (int) db()->lastInsertId();
}

function update(string $table, int $id, array $data): void
{
    $set = implode(', ', array_map(fn ($c) => "`$c` = ?", array_keys($data)));
    q("UPDATE `$table` SET $set WHERE id = ?", [...array_values($data), $id]);
}

function placeholders(array $values): string
{
    return implode(', ', array_fill(0, count($values), '?'));
}

/** Baris berdasarkan id, atau 404. */
function find_or_fail(string $table, int $id): array
{
    return row("SELECT * FROM `$table` WHERE id = ?", [$id]) ?? fail('Data tidak ditemukan.', 404);
}

/** Semua berhasil atau semua batal. Diulang bila dua kasir saling menunggu (deadlock). */
function transaction(callable $fn): mixed
{
    for ($try = 1; ; $try++) {
        db()->beginTransaction();
        try {
            $result = $fn();
            db()->commit();

            return $result;
        } catch (Throwable $e) {
            if (db()->inTransaction()) {
                db()->rollBack();
            }
            $retry = $e instanceof PDOException && in_array($e->errorInfo[1] ?? 0, [1213, 1205, 1020], true);
            if (! $retry || $try >= 5) {
                throw $e;
            }
            usleep(random_int(10, 60) * 1000);
        }
    }
}
