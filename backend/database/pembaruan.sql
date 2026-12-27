-- Tabel tambahan untuk database yang sudah berjalan. Aman dijalankan berulang kali dan tidak mengubah data lama.
-- VPS: lihat README langkah 3.11. XAMPP: phpMyAdmin, pilih database kasir_kafe, lalu Import file ini.

-- Catatan aktivitas: siapa mengubah transaksi, harga, setelan, dan pengguna.
CREATE TABLE IF NOT EXISTS `activity_logs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) unsigned DEFAULT NULL,
  `user_name` varchar(255) NOT NULL,
  `summary` text NOT NULL,
  `created_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `activity_logs_user_id_foreign` (`user_id`),
  CONSTRAINT `activity_logs_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Penanda permintaan bayar, supaya permintaan yang terkirim dua kali tidak menjadi dua struk.
CREATE TABLE IF NOT EXISTS `order_requests` (
  `request_id` char(32) NOT NULL,
  `order_id` bigint(20) unsigned DEFAULT NULL,
  `created_at` datetime NOT NULL,
  PRIMARY KEY (`request_id`),
  KEY `order_requests_order_id_foreign` (`order_id`),
  CONSTRAINT `order_requests_order_id_foreign` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
