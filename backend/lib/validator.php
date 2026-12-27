<?php
// Pemeriksaan data masukan. Setiap metode mengembalikan nilai bersih atau mencatat kesalahan.
declare(strict_types=1);

class Validator
{
    private array $errors = [];

    public function __construct(private array $data)
    {
    }

    public function error(string $key, string $message): mixed
    {
        $this->errors[$key][] = $message;

        return null;
    }

    /** Hentikan dengan 422 bila ada kesalahan. */
    public function check(): void
    {
        if ($this->errors) {
            throw new ApiError(reset($this->errors)[0], 422, $this->errors);
        }
    }

    private function get(string $key, string $label, bool $required): mixed
    {
        $v = $this->data[$key] ?? null;
        if ($required && ($v === null || $v === '' || $v === [])) {
            $this->error($key, "$label wajib diisi.");
        }

        return $v;
    }

    public function text(string $key, string $label, int $max, bool $required = true): ?string
    {
        $v = $this->get($key, $label, $required);
        if ($v === null) {
            return null;
        }
        if (! is_string($v)) {
            return $this->error($key, "$label harus berupa teks.");
        }

        return mb_strlen($v) > $max ? $this->error($key, "$label maksimal $max karakter.") : $v;
    }

    public function number(string $key, string $label, bool $required = true, float $min = 0, float $max = 999999999): ?float
    {
        $v = $this->get($key, $label, $required);
        if ($v === null || $v === '') {
            return null;
        }
        if (! is_numeric($v)) {
            return $this->error($key, "$label harus berupa angka.");
        }

        return $this->range($key, $label, (float) $v, $min, $max);
    }

    public function int(string $key, string $label, bool $required = true, int $min = 0, int $max = 999999999): ?int
    {
        $v = $this->get($key, $label, $required);
        if ($v === null || $v === '') {
            return null;
        }
        $n = is_bool($v) || is_array($v) ? false : filter_var($v, FILTER_VALIDATE_INT);
        if ($n === false) {
            return $this->error($key, "$label harus berupa angka bulat.");
        }

        return $this->range($key, $label, $n, $min, $max);
    }

    private function range(string $key, string $label, int|float $n, int|float $min, int|float $max): int|float|null
    {
        if ($n < $min) {
            return $this->error($key, "$label minimal ".num($min).'.');
        }

        return $n > $max ? $this->error($key, "$label maksimal ".num($max).'.') : $n;
    }

    public function bool(string $key, string $label, bool $required = true): ?bool
    {
        $v = $this->get($key, $label, $required);
        if ($v === null) {
            return null;
        }

        return in_array($v, [true, false, 0, 1, '0', '1'], true)
            ? (bool) $v
            : $this->error($key, "$label harus ya atau tidak.");
    }

    public function choice(string $key, string $label, array $options, bool $required = true): mixed
    {
        $v = $this->get($key, $label, $required);
        if ($v === null) {
            return null;
        }
        foreach ($options as $o) {
            if (is_scalar($v) && (string) $v === (string) $o) {
                return $o;
            }
        }

        return $this->error($key, "$label tidak valid.");
    }

    public function color(string $key, string $label): ?string
    {
        $v = $this->text($key, $label, 7);
        if ($v !== null && ! preg_match('/^#[0-9a-f]{6}$/iD', $v)) {
            return $this->error($key, "$label tidak valid.");
        }

        return $v === null ? null : strtolower($v);
    }

    public function list(string $key, string $label): array
    {
        $v = $this->get($key, $label, true);
        if ($v !== null && ! is_array($v)) {
            $this->error($key, "$label tidak valid.");
        }

        return is_array($v) ? $v : [];
    }

    public function unique(string $table, string $column, ?string $value, string $message, ?int $exceptId = null): void
    {
        if ($value !== null && value("SELECT 1 FROM `$table` WHERE `$column` = ? AND id <> ?", [$value, $exceptId ?? 0])) {
            $this->error($column, $message);
        }
    }
}

function rupiah(int|float $n): string
{
    return 'Rp'.number_format((float) $n, 0, ',', '.');
}

/** Angka gaya Indonesia tanpa nol di belakang koma, mis. 11.250 atau 0,5. */
function num(float|int $n): string
{
    return rtrim(rtrim(number_format((float) $n, 2, ',', '.'), '0'), ',');
}
