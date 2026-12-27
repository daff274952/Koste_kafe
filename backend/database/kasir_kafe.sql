-- Database Kasir Kafe K (MySQL / MariaDB)
-- Impor lewat phpMyAdmin (tab Import) atau: mysql -u root < kasir_kafe.sql
-- Tabel dan data yang sudah ada tidak ditimpa.
-- Akun contoh: superadmin@kafe.test / super123, admin@kafe.test / admin123 dan kasir@kafe.test / kasir123 (segera ganti).

SET NAMES utf8mb4;
CREATE DATABASE IF NOT EXISTS kasir_kafe CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE kasir_kafe;

CREATE TABLE IF NOT EXISTS `users` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` varchar(10) NOT NULL DEFAULT 'kasir',
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_email_unique` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `settings` (
  `key` varchar(50) NOT NULL,
  `value` text DEFAULT NULL,
  PRIMARY KEY (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ingredients` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `unit` varchar(5) NOT NULL,
  `stock` decimal(14,2) NOT NULL DEFAULT 0.00,
  `min_stock` decimal(14,2) NOT NULL DEFAULT 0.00,
  `purchase_price` decimal(14,2) NOT NULL DEFAULT 0.00,
  `purchase_qty` decimal(14,2) NOT NULL DEFAULT 0.00,
  `sort` int(10) unsigned NOT NULL DEFAULT 0,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ingredients_name_unique` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `categories` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(20) NOT NULL,
  `art_type` varchar(10) NOT NULL DEFAULT 'cup',
  `color` varchar(7) NOT NULL DEFAULT '#c98a4b',
  `sort` int(10) unsigned NOT NULL DEFAULT 0,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `categories_name_unique` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `menus` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `category_id` bigint(20) unsigned NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `price` int(10) unsigned NOT NULL,
  `art_type` varchar(10) NOT NULL DEFAULT 'cup',
  `color` varchar(7) NOT NULL DEFAULT '#c98a4b',
  `image_path` varchar(255) DEFAULT NULL,
  `options` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`options`)),
  `min_portions` int(10) unsigned NOT NULL DEFAULT 5,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `sort` int(10) unsigned NOT NULL DEFAULT 0,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `menus_name_unique` (`name`),
  KEY `menus_category_id_foreign` (`category_id`),
  CONSTRAINT `menus_category_id_foreign` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `menu_ingredient` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `menu_id` bigint(20) unsigned NOT NULL,
  `ingredient_id` bigint(20) unsigned NOT NULL,
  `qty` decimal(12,2) NOT NULL,
  `for_hot` tinyint(1) NOT NULL DEFAULT 0 COMMENT '1 = resep panas untuk menu panas & dingin',
  PRIMARY KEY (`id`),
  UNIQUE KEY `menu_ingredient_unique` (`menu_id`,`ingredient_id`,`for_hot`),
  KEY `menu_ingredient_ingredient_id_foreign` (`ingredient_id`),
  CONSTRAINT `menu_ingredient_ingredient_id_foreign` FOREIGN KEY (`ingredient_id`) REFERENCES `ingredients` (`id`),
  CONSTRAINT `menu_ingredient_menu_id_foreign` FOREIGN KEY (`menu_id`) REFERENCES `menus` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `promos` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `code` varchar(16) NOT NULL,
  `type` varchar(10) NOT NULL,
  `value` decimal(12,2) NOT NULL,
  `max_discount` int(10) unsigned NOT NULL DEFAULT 0,
  `min_order` int(10) unsigned NOT NULL DEFAULT 0,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `promos_code_unique` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `orders` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `number` int(10) unsigned NOT NULL,
  `user_id` bigint(20) unsigned DEFAULT NULL,
  `cashier_name` varchar(255) NOT NULL,
  `customer_name` varchar(60) DEFAULT NULL,
  `payment_method` varchar(20) NOT NULL,
  `promo_code` varchar(16) DEFAULT NULL,
  `subtotal` int(10) unsigned NOT NULL,
  `discount` int(10) unsigned NOT NULL DEFAULT 0,
  `tax_rate` decimal(5,2) NOT NULL DEFAULT 0.00,
  `tax` int(10) unsigned NOT NULL DEFAULT 0,
  `total` int(10) unsigned NOT NULL,
  `cash_received` int(10) unsigned DEFAULT NULL,
  `change_amount` int(10) unsigned NOT NULL DEFAULT 0,
  `hpp` decimal(14,2) NOT NULL DEFAULT 0.00,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `orders_number_unique` (`number`),
  KEY `orders_user_id_foreign` (`user_id`),
  KEY `orders_created_at_index` (`created_at`),
  CONSTRAINT `orders_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `order_items` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `order_id` bigint(20) unsigned NOT NULL,
  `menu_id` bigint(20) unsigned DEFAULT NULL,
  `menu_name` varchar(255) NOT NULL,
  `options` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`options`)),
  `note` varchar(100) DEFAULT NULL,
  `qty` int(10) unsigned NOT NULL,
  `unit_price` int(10) unsigned NOT NULL,
  `unit_hpp` decimal(14,2) NOT NULL DEFAULT 0.00,
  `subtotal` int(10) unsigned NOT NULL,
  PRIMARY KEY (`id`),
  KEY `order_items_order_id_foreign` (`order_id`),
  KEY `order_items_menu_id_foreign` (`menu_id`),
  CONSTRAINT `order_items_menu_id_foreign` FOREIGN KEY (`menu_id`) REFERENCES `menus` (`id`) ON DELETE SET NULL,
  CONSTRAINT `order_items_order_id_foreign` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `stock_movements` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ingredient_id` bigint(20) unsigned NOT NULL,
  `type` varchar(10) NOT NULL,
  `qty_change` decimal(14,2) NOT NULL,
  `stock_after` decimal(14,2) NOT NULL,
  `order_id` bigint(20) unsigned DEFAULT NULL,
  `user_id` bigint(20) unsigned DEFAULT NULL,
  `note` varchar(100) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `stock_movements_ingredient_id_foreign` (`ingredient_id`),
  KEY `stock_movements_order_id_foreign` (`order_id`),
  KEY `stock_movements_user_id_foreign` (`user_id`),
  CONSTRAINT `stock_movements_ingredient_id_foreign` FOREIGN KEY (`ingredient_id`) REFERENCES `ingredients` (`id`) ON DELETE CASCADE,
  CONSTRAINT `stock_movements_order_id_foreign` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE SET NULL,
  CONSTRAINT `stock_movements_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Token login. Yang disimpan hanya hash-nya.
CREATE TABLE IF NOT EXISTS `api_tokens` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) unsigned NOT NULL,
  `token_hash` char(64) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `api_tokens_token_hash_unique` (`token_hash`),
  KEY `api_tokens_user_id_foreign` (`user_id`),
  CONSTRAINT `api_tokens_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Percobaan login yang gagal, untuk membatasi tebak-tebakan kata sandi.
CREATE TABLE IF NOT EXISTS `login_attempts` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ip` varchar(45) NOT NULL,
  `created_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `login_attempts_ip_index` (`ip`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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

-- ---- Data contoh ----

INSERT IGNORE INTO `users` (`id`, `name`, `email`, `password`, `role`, `created_at`, `updated_at`) VALUES
(1,'Admin Kafe','admin@kafe.test','$2y$12$iHu8LseKOOQFfcUhSdvC1edxveo07Iac/FrQpeR1QuoG8hVGSrA92','admin',NOW(),NOW()),
(2,'Jelly Grande','kasir@kafe.test','$2y$12$5rEgW1z8xDN1TfkgekjCnOBSU5ae4SuOe8/uVb8H4VvgADASjsO5C','kasir',NOW(),NOW()),
(3,'Super Admin','superadmin@kafe.test','$2y$10$RxgFMnMpuOyUkVjPRln5YuzniHllvWAQFkaeY9kZod7.S8dnPT2qK','superadmin',NOW(),NOW());

INSERT IGNORE INTO `settings` (`key`, `value`) VALUES
('address',''),
('cafe_name','Koste Cafe'),
('receipt_footer','Terima kasih, sampai jumpa lagi!'),
('tax_rate','10');

INSERT IGNORE INTO `ingredients` (`id`, `name`, `unit`, `stock`, `min_stock`, `purchase_price`, `purchase_qty`, `sort`, `created_at`, `updated_at`) VALUES
(1,'Biji kopi','g',1000.00,200.00,250000.00,1000.00,1,NOW(),NOW()),
(2,'Susu segar','ml',5000.00,1000.00,22000.00,1000.00,2,NOW(),NOW()),
(3,'Whipped cream','g',400.00,100.00,60000.00,1000.00,3,NOW(),NOW()),
(4,'Sirup karamel','ml',600.00,100.00,120000.00,750.00,4,NOW(),NOW()),
(5,'Cokelat bubuk','g',500.00,100.00,90000.00,1000.00,5,NOW(),NOW()),
(6,'Sirup peppermint','ml',300.00,60.00,130000.00,750.00,6,NOW(),NOW()),
(7,'Gula aren cair','ml',800.00,150.00,45000.00,1000.00,7,NOW(),NOW()),
(8,'Jeruk','pcs',12.00,6.00,2500.00,1.00,8,NOW(),NOW()),
(9,'Alpukat','pcs',3.00,4.00,8000.00,1.00,9,NOW(),NOW()),
(10,'Stroberi','g',1000.00,240.00,60000.00,1000.00,10,NOW(),NOW()),
(11,'Yogurt','ml',1000.00,200.00,40000.00,1000.00,11,NOW(),NOW()),
(12,'Gula cair','ml',1000.00,150.00,20000.00,1000.00,12,NOW(),NOW()),
(13,'Bubuk matcha','g',200.00,40.00,300000.00,1000.00,13,NOW(),NOW()),
(14,'Kentang beku','g',3000.00,600.00,45000.00,1000.00,14,NOW(),NOW()),
(15,'Croissant','pcs',3.00,4.00,9000.00,1.00,15,NOW(),NOW()),
(16,'Nasi','g',3000.00,800.00,14000.00,1000.00,16,NOW(),NOW()),
(17,'Telur','pcs',10.00,4.00,2200.00,1.00,17,NOW(),NOW()),
(18,'Ayam fillet','g',1500.00,360.00,65000.00,1000.00,18,NOW(),NOW()),
(19,'Cheesecake (potong)','pcs',6.00,2.00,12000.00,1.00,19,NOW(),NOW()),
(20,'Tiramisu (potong)','pcs',0.00,2.00,13000.00,1.00,20,NOW(),NOW());

INSERT IGNORE INTO `categories` (`id`, `name`, `art_type`, `color`, `sort`, `created_at`, `updated_at`) VALUES
(1,'Kopi','cup','#4a2c1b',1,NOW(),NOW()),
(2,'Jus','juice','#f7a928',2,NOW(),NOW()),
(3,'Susu','latte','#9cbf6a',3,NOW(),NOW()),
(4,'Snack','fries','#f2c14e',4,NOW(),NOW()),
(5,'Nasi','bowl','#c8743a',5,NOW(),NOW()),
(6,'Dessert','cake','#f5dca8',6,NOW(),NOW());

INSERT IGNORE INTO `menus` (`id`, `name`, `category_id`, `description`, `price`, `art_type`, `color`, `image_path`, `options`, `min_portions`, `is_active`, `sort`, `created_at`, `updated_at`) VALUES
(1,'Caramel Frappuccino',1,'Sirup karamel dengan kopi, susu, dan whipped cream',38000,'frappe','#c98a4b',NULL,'{\"temp\":\"both\",\"size\":true,\"sugar\":true,\"ice\":true,\"size_s\":-3000,\"size_l\":5000}',5,1,1,NOW(),NOW()),
(2,'Chocolate Frappuccino',1,'Cokelat manis dengan kopi, susu, dan whipped cream',42000,'frappe','#7b4a33',NULL,'{\"temp\":\"both\",\"size\":true,\"sugar\":true,\"ice\":true,\"size_s\":-3000,\"size_l\":5000}',5,1,2,NOW(),NOW()),
(3,'Peppermint Macchiato',1,'Peppermint segar dipadu cokelat dan espresso',45000,'latte','#c79a72',NULL,'{\"temp\":\"both\",\"size\":true,\"sugar\":true,\"ice\":true,\"size_s\":-3000,\"size_l\":5000}',5,1,3,NOW(),NOW()),
(4,'Coffee Latte Frappuccino',1,'Kopi spesial, krim cokelat, dan whipped cream',40000,'frappe','#b98a63',NULL,'{\"temp\":\"both\",\"size\":true,\"sugar\":true,\"ice\":true,\"size_s\":-3000,\"size_l\":5000}',5,1,4,NOW(),NOW()),
(5,'Americano',1,'Espresso dengan air, ringan dan bersih',25000,'cup','#4a2c1b',NULL,'{\"temp\":\"hot\",\"size\":true,\"sugar\":false,\"ice\":false,\"size_s\":-3000,\"size_l\":7000}',5,1,5,NOW(),NOW()),
(6,'Kopi Susu Gula Aren',1,'Espresso, susu segar, dan gula aren',28000,'latte','#dcb994',NULL,'{\"temp\":\"both\",\"size\":true,\"sugar\":true,\"ice\":true,\"size_s\":-3000,\"size_l\":5000}',5,1,6,NOW(),NOW()),
(7,'Jus Jeruk',2,'Jeruk peras segar tanpa pengawet',22000,'juice','#f7a928',NULL,'{\"temp\":\"both\",\"size\":true,\"sugar\":true,\"ice\":true,\"size_s\":-3000,\"size_l\":5000}',5,1,7,NOW(),NOW()),
(8,'Jus Alpukat',2,'Alpukat mentega dengan susu cokelat',27000,'juice','#a8c25a',NULL,'{\"temp\":\"both\",\"size\":true,\"sugar\":true,\"ice\":true,\"size_s\":-3000,\"size_l\":5000}',5,1,8,NOW(),NOW()),
(9,'Jus Stroberi',2,'Stroberi segar diblender dengan yogurt',26000,'juice','#ee6a82',NULL,'{\"temp\":\"both\",\"size\":true,\"sugar\":true,\"ice\":true,\"size_s\":-3000,\"size_l\":5000}',5,1,9,NOW(),NOW()),
(10,'Matcha Latte',3,'Matcha Jepang dengan susu segar',35000,'latte','#9cbf6a',NULL,'{\"temp\":\"both\",\"size\":true,\"sugar\":true,\"ice\":true,\"size_s\":-3000,\"size_l\":5000}',5,1,10,NOW(),NOW()),
(11,'Susu Cokelat',3,'Cokelat Belgia dengan susu hangat',30000,'cup','#8a5a3c',NULL,'{\"temp\":\"both\",\"size\":true,\"sugar\":true,\"ice\":true,\"size_s\":-3000,\"size_l\":5000}',5,1,11,NOW(),NOW()),
(12,'Kentang Goreng',4,'Kentang renyah dengan saus pilihan',24000,'fries','#f2c14e',NULL,'{\"temp\":\"none\",\"size\":false,\"sugar\":false,\"ice\":false,\"size_s\":-3000,\"size_l\":5000}',5,1,12,NOW(),NOW()),
(13,'Croissant Mentega',4,'Croissant berlapis, dipanggang setiap pagi',26000,'crois','#dca056',NULL,'{\"temp\":\"none\",\"size\":false,\"sugar\":false,\"ice\":false,\"size_s\":-3000,\"size_l\":5000}',5,1,13,NOW(),NOW()),
(14,'Nasi Goreng Kampung',5,'Nasi goreng dengan telur mata sapi',35000,'bowl','#c8743a',NULL,'{\"temp\":\"none\",\"size\":false,\"sugar\":false,\"ice\":false,\"size_s\":-3000,\"size_l\":5000}',5,1,14,NOW(),NOW()),
(15,'Nasi Ayam Teriyaki',5,'Ayam teriyaki, nasi hangat, dan wijen',38000,'bowl','#a9532c',NULL,'{\"temp\":\"none\",\"size\":false,\"sugar\":false,\"ice\":false,\"size_s\":-3000,\"size_l\":5000}',5,1,15,NOW(),NOW()),
(16,'Cheesecake',6,'Keju lembut dengan saus stroberi',32000,'cake','#f5dca8',NULL,'{\"temp\":\"none\",\"size\":false,\"sugar\":false,\"ice\":false,\"size_s\":-3000,\"size_l\":5000}',5,1,16,NOW(),NOW()),
(17,'Tiramisu',6,'Mascarpone, kopi, dan bubuk kakao',34000,'cake','#efe0c8',NULL,'{\"temp\":\"none\",\"size\":false,\"sugar\":false,\"ice\":false,\"size_s\":-3000,\"size_l\":5000}',5,1,17,NOW(),NOW());

INSERT IGNORE INTO `menu_ingredient` (`id`, `menu_id`, `ingredient_id`, `qty`) VALUES
(1,1,1,18.00),
(2,1,2,150.00),
(3,1,3,20.00),
(4,1,4,30.00),
(5,2,1,18.00),
(6,2,2,150.00),
(7,2,3,20.00),
(8,2,5,25.00),
(9,3,1,18.00),
(10,3,2,180.00),
(11,3,5,15.00),
(12,3,6,15.00),
(13,4,1,18.00),
(14,4,2,150.00),
(15,4,3,20.00),
(16,4,5,10.00),
(17,5,1,18.00),
(18,6,1,18.00),
(19,6,2,150.00),
(20,6,7,30.00),
(21,7,8,3.00),
(22,7,12,15.00),
(23,8,9,1.00),
(24,8,2,100.00),
(25,8,5,10.00),
(26,8,12,15.00),
(27,9,10,120.00),
(28,9,11,80.00),
(29,9,12,15.00),
(30,10,13,8.00),
(31,10,2,200.00),
(32,11,2,200.00),
(33,11,5,30.00),
(34,12,14,150.00),
(35,13,15,1.00),
(36,14,16,200.00),
(37,14,17,1.00),
(38,15,16,200.00),
(39,15,18,120.00),
(40,16,19,1.00),
(41,17,20,1.00);

INSERT IGNORE INTO `promos` (`id`, `code`, `type`, `value`, `max_discount`, `min_order`, `is_active`, `created_at`, `updated_at`) VALUES
(1,'HEMAT10','percent',10.00,0,0,1,NOW(),NOW()),
(2,'KOPI20','amount',20000.00,0,100000,1,NOW(),NOW()),
(3,'PAGI15','percent',15.00,25000,0,1,NOW(),NOW());

INSERT IGNORE INTO `stock_movements` (`id`, `ingredient_id`, `type`, `qty_change`, `stock_after`, `order_id`, `user_id`, `note`, `created_at`, `updated_at`) VALUES
(1,1,'restock',1000.00,1000.00,NULL,NULL,'Stok awal',NOW(),NOW()),
(2,2,'restock',5000.00,5000.00,NULL,NULL,'Stok awal',NOW(),NOW()),
(3,3,'restock',400.00,400.00,NULL,NULL,'Stok awal',NOW(),NOW()),
(4,4,'restock',600.00,600.00,NULL,NULL,'Stok awal',NOW(),NOW()),
(5,5,'restock',500.00,500.00,NULL,NULL,'Stok awal',NOW(),NOW()),
(6,6,'restock',300.00,300.00,NULL,NULL,'Stok awal',NOW(),NOW()),
(7,7,'restock',800.00,800.00,NULL,NULL,'Stok awal',NOW(),NOW()),
(8,8,'restock',12.00,12.00,NULL,NULL,'Stok awal',NOW(),NOW()),
(9,9,'restock',3.00,3.00,NULL,NULL,'Stok awal',NOW(),NOW()),
(10,10,'restock',1000.00,1000.00,NULL,NULL,'Stok awal',NOW(),NOW()),
(11,11,'restock',1000.00,1000.00,NULL,NULL,'Stok awal',NOW(),NOW()),
(12,12,'restock',1000.00,1000.00,NULL,NULL,'Stok awal',NOW(),NOW()),
(13,13,'restock',200.00,200.00,NULL,NULL,'Stok awal',NOW(),NOW()),
(14,14,'restock',3000.00,3000.00,NULL,NULL,'Stok awal',NOW(),NOW()),
(15,15,'restock',3.00,3.00,NULL,NULL,'Stok awal',NOW(),NOW()),
(16,16,'restock',3000.00,3000.00,NULL,NULL,'Stok awal',NOW(),NOW()),
(17,17,'restock',10.00,10.00,NULL,NULL,'Stok awal',NOW(),NOW()),
(18,18,'restock',1500.00,1500.00,NULL,NULL,'Stok awal',NOW(),NOW()),
(19,19,'restock',6.00,6.00,NULL,NULL,'Stok awal',NOW(),NOW());
