<?php
// Membaca permintaan dan mengirim jawaban JSON.
declare(strict_types=1);

class ApiError extends Exception
{
    public function __construct(string $message, public int $status = 422, public array $errors = [])
    {
        parent::__construct($message);
    }
}

function fail(string $message, int $status = 422, ?string $field = null): never
{
    throw new ApiError($message, $status, $field ? [$field => [$message]] : []);
}

function json(mixed $data, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
}

function no_content(): void
{
    http_response_code(204);
}

/** Alamat setelah "/api", mis. "/menus/3". */
function request_path(): string
{
    [, $path] = split_uri();

    return rtrim($path, '/') ?: '/';
}

/** Alamat dasar aplikasi, mis. "http://localhost/kasir-kafe%202". */
function base_url(): string
{
    $https = ! empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';

    return ($https ? 'https' : 'http').'://'.($_SERVER['HTTP_HOST'] ?? 'localhost').split_uri()[0];
}

function split_uri(): array
{
    $uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/';
    $pos = strrpos($uri, '/api/');

    return $pos === false ? ['', '/'] : [substr($uri, 0, $pos), substr($uri, $pos + 4)];
}

/** Isi permintaan (JSON). Teks dirapikan spasinya dan teks kosong menjadi null, kecuali kata sandi. */
function body(): array
{
    $data = json_decode(file_get_contents('php://input') ?: '[]', true);
    if (! is_array($data)) {
        fail('Format data tidak valid.', 400);
    }
    $clean = function ($v, $k) use (&$clean) {
        if (is_array($v)) {
            return array_combine(array_keys($v), array_map($clean, $v, array_keys($v)));
        }
        if (! is_string($v) || in_array($k, ['password', 'current_password'], true)) {
            return $v;
        }
        $v = trim($v);

        return $v === '' ? null : $v;
    };

    return $clean($data, null);
}

function now(): string
{
    return date('Y-m-d H:i:s');
}

function iso(?string $datetime): ?string
{
    return $datetime ? date('c', strtotime($datetime)) : null;
}

/** Tanggal dari ?from= / ?to= sebagai Y-m-d, atau null. */
function query_date(string $key): ?string
{
    $v = $_GET[$key] ?? '';
    if ($v === '') {
        return null;
    }
    $d = is_string($v) ? DateTime::createFromFormat('!Y-m-d', $v) : false;
    if (! $d || $d->format('Y-m-d') !== $v) {
        fail('Tanggal harus berformat TTTT-BB-HH.', 422, $key);
    }

    return $v;
}
