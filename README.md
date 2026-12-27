# Koste Cafe — profil kafe dan kasir (PHP + React)

Aplikasi kasir (POS) kafe: menu dengan foto dan pilihan suhu/ukuran/gula/es, tagihan dan pembayaran, struk, stok bahan dengan resep per menu (stok menu dihitung dari stok bahan), promo, riwayat transaksi, serta laporan laba dan HPP. Alamat utama menampilkan halaman profil kafe untuk pengunjung; staf masuk lewat tombol **Masuk** (alamat langsung: tambahkan `#kasir`).

```
kasir-kafe/
├── .htaccess   mengatur alamat yang bisa dibuka dari browser (Apache/XAMPP)
├── app/        hasil build tampilan (dibuat oleh "npm run build")
├── backend/    PHP murni — tanpa framework dan tanpa Composer
│   ├── config.php   pengaturan database dan zona waktu (di server: config.local.php)
│   ├── index.php    daftar alamat API
│   ├── api/         isi setiap fitur (menu, bahan, pesanan, laporan, ...)
│   ├── lib/         database, login, pemeriksaan data, hitungan menu
│   ├── database/    kasir_kafe.sql
│   └── uploads/     foto menu
└── frontend/   React 18 + Vite — kode sumber tampilan
```

## Yang dibutuhkan

- XAMPP dengan PHP 8.1 atau lebih baru (Apache + MySQL/MariaDB)
- Node.js 18 atau lebih baru (hanya untuk mengubah tampilan)

## 1. Menjalankan

1. Taruh folder ini di `C:\xampp\htdocs`.
2. Nyalakan **Apache** dan **MySQL** di XAMPP Control Panel.
3. Buka http://localhost/phpmyadmin → **Import** → pilih `backend/database/kasir_kafe.sql`. Database, tabel, dan data contoh dibuat otomatis.
4. Buka **http://localhost/kasir-kafe%202/** (sesuaikan dengan nama folder).

Bila pengguna atau kata sandi MySQL Anda bukan bawaan XAMPP (`root` tanpa sandi), ubah di `backend/config.php`.

Untuk memasang di internet, lihat [Deploy ke VPS (koste.my.id)](#3-deploy-ke-vps-kostemyid).

### Akun contoh

| Peran | Email | Kata sandi |
|---|---|---|
| Super Admin | superadmin@kafe.test | super123 |
| Admin | admin@kafe.test | admin123 |
| Kasir | kasir@kafe.test | kasir123 |

Segera ganti/hapus akun contoh dari menu **Setelan → Pengguna** sebelum dipakai sungguhan.

## 2. Mengubah tampilan

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173, API diteruskan ke Apache
npm run build      # hasil build masuk ke folder app/
```

Bila nama folder di htdocs berbeda, salin `frontend/.env.example` ke `frontend/.env` dan ubah `VITE_BACKEND_URL`.

### Halaman profil, logo, dan aplikasi (PWA)

- Isi halaman profil (tentang kafe, alamat, jam buka, WhatsApp, Instagram) diatur Super Admin di **Setelan**. Daftar menunya diambil dari menu yang aktif.
- Logo ada di `frontend/src/assets/`, ikon aplikasi dan favicon di `frontend/public/icons/`.
- Aplikasi bisa dipasang di HP atau komputer. Android/Chrome/Edge: tombol **Pasang aplikasi** di halaman masuk, atau menu browser → **Instal aplikasi**. iPhone: Safari → **Bagikan** → **Tambah ke Layar Utama**.
- Pemasangan butuh HTTPS (kecuali di `localhost`). Tanpa internet, halaman tetap terbuka, tetapi transaksi, stok, dan laporan tetap perlu tersambung ke server.

## 3. Deploy ke VPS (koste.my.id)

Panduan ini untuk VPS **Ubuntu 22.04 / 24.04** dengan **Nginx**, PHP-FPM, dan **MySQL 8**. Kode diambil dari **GitHub**. VPS tidak perlu Node.js, karena hasil build tampilan (folder `app/`) ikut disimpan di GitHub.

Ganti tulisan berikut di semua perintah:

| Tulisan | Isi dengan |
|---|---|
| `IP_VPS` | alamat IP VPS Anda |
| `USERNAME` | nama pengguna GitHub Anda |
| `KATA_SANDI_DB` | kata sandi database yang panjang dan acak: campur huruf besar, huruf kecil, angka, dan tanda `-` atau `_` (hindari tanda kutip dan `\`) |

Perintah bertanda **[Windows]** dijalankan di PowerShell komputer Anda. Perintah bertanda **[VPS]** dijalankan setelah masuk lewat `ssh root@IP_VPS`. Bila Anda masuk bukan sebagai root, ganti `root` dengan nama pengguna Anda.

### 3.1 Ganti akun contoh lebih dulu

Kata sandi akun contoh tertulis di README ini, jadi jangan sampai ikut online. Di aplikasi lokal:

1. Masuk sebagai Super Admin, buka **Setelan → Pengguna**, lalu buat akun Super Admin baru dengan email dan kata sandi Anda sendiri. Buat juga akun Admin dan Kasir baru bila perlu.
2. Keluar, lalu masuk dengan akun Super Admin yang baru.
3. Hapus `superadmin@kafe.test`, `admin@kafe.test`, dan `kasir@kafe.test`. Riwayat transaksinya tidak ikut terhapus.

### 3.2 Arahkan domain ke VPS

Di panel tempat Anda membeli domain, buka pengaturan DNS `koste.my.id` dan tambahkan:

| Tipe | Nama | Isi |
|---|---|---|
| A | `@` | `IP_VPS` |
| A | `www` | `IP_VPS` |

Hapus record A/AAAA lama untuk nama yang sama bila ada. Periksa hasilnya (biasanya beberapa menit, paling lama sekitar 24 jam):

**[Windows]**

```powershell
nslookup koste.my.id
```

Lanjutkan ke langkah HTTPS (3.8) hanya setelah alamat yang muncul sudah `IP_VPS`.

### 3.3 Unggah kode ke GitHub

Buka https://github.com/new dan buat repositori bernama `kasir-kafe`. Pilih **Private**, dan jangan centang pembuatan README.

**[Windows]**

```powershell
cd "C:\xampp\htdocs\kasir-kafe 2"
npm --prefix frontend run build
git init -b main
git add .
git commit -m "Versi awal kasir kafe"
git remote add origin https://github.com/USERNAME/kasir-kafe.git
git push -u origin main
```

Saat `push`, jendela login GitHub muncul di browser. Bila Git meminta identitas, jalankan `git config --global user.name "Nama Anda"` dan `git config --global user.email "email@anda.com"`, lalu ulangi `git commit`.

Data kafe **tidak** ikut ke GitHub: isi database dan foto menu dikirim terpisah di langkah 3.6, dan kata sandi database hanya ditulis di VPS (`config.local.php`, diabaikan oleh `.gitignore`).

### 3.4 Pasang Nginx, PHP, dan MySQL

**[VPS]**

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y nginx mysql-server git php-fpm php-cli php-mysql php-mbstring certbot python3-certbot-nginx
php -v                       # harus 8.1 atau lebih baru
ls /run/php/                 # harus ada php-fpm.sock
sudo mysql -e "SELECT VERSION()"   # harus 8.0 atau lebih baru
```

Bila MySQL sudah terpasang di VPS, hapus `mysql-server` dari perintah `apt install` di atas. Bila `sudo mysql` ditolak karena root MySQL Anda memakai kata sandi, ganti semua `sudo mysql` di panduan ini dengan `mysql -u root -p`.

Bila Apache sudah terpasang di VPS itu, port 80 akan bentrok. Matikan dengan `sudo systemctl disable --now apache2`, asalkan tidak dipakai situs lain.

Izinkan unggahan foto sampai 4 MB:

```bash
PHPV=$(php -r 'echo PHP_MAJOR_VERSION.".".PHP_MINOR_VERSION;')
printf 'upload_max_filesize = 5M\npost_max_size = 6M\n' | sudo tee /etc/php/$PHPV/fpm/conf.d/99-koste.ini
sudo systemctl restart php$PHPV-fpm
```

Buka hanya SSH dan web di firewall:

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
```

Bila SSH Anda memakai port selain 22, izinkan port itu dulu sebelum `ufw enable`, supaya Anda tidak terkunci dari VPS. Bila penyedia VPS punya firewall sendiri di panelnya, buka juga port 80 dan 443 di sana.

### 3.5 Ambil kode dari GitHub

Repositori private butuh kunci. Buat *deploy key* yang hanya bisa membaca repositori ini:

**[VPS]**

```bash
sudo mkdir -p -m 700 /root/.ssh
sudo ssh-keygen -t ed25519 -N "" -C "vps-koste" -f /root/.ssh/koste_deploy
sudo cat /root/.ssh/koste_deploy.pub
```

Salin baris yang muncul. Di GitHub, buka repositori → **Settings → Deploy keys → Add deploy key**, tempel, dan biarkan **Allow write access** tidak dicentang. Lalu ambil kodenya:

```bash
sudo git clone -c core.sshCommand="ssh -i /root/.ssh/koste_deploy -o IdentitiesOnly=yes" git@github.com:daff274952/Koste_kafe.git /var/www/koste
```

Saat ditanya soal keaslian `github.com`, cocokkan sidik jarinya dengan [daftar resmi GitHub](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/githubs-ssh-key-fingerprints), lalu ketik `yes`.

### 3.6 Pindahkan data dan siapkan database

**[Windows]** Ekspor database (menu, resep, stok, transaksi, dan pengguna Anda ikut semua), lalu kirim bersama foto menu:

```powershell
cd "C:\xampp\htdocs\kasir-kafe 2"
C:\xampp\mysql\bin\mysqldump.exe -u root --default-character-set=utf8mb4 --result-file="$env:TEMP\koste.sql" kasir_kafe
scp "$env:TEMP\koste.sql" root@optikmelati.my.id:/tmp/
scp -r backend/uploads/menus root@optikmelati.my.id:/tmp/koste-foto
```

**[VPS]** Buka MySQL dengan `sudo mysql`, lalu jalankan:

```sql
CREATE DATABASE kasir_kafe CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'koste'@'localhost' IDENTIFIED BY 'KATA_SANDI_DB';
GRANT SELECT, INSERT, UPDATE, DELETE ON kasir_kafe.* TO 'koste'@'localhost';
EXIT;
```

XAMPP memakai MariaDB, jadi baris khusus MariaDB di awal file ekspor dibuang dulu (perintah `sed`) supaya tidak ditolak MySQL. Impor data, keluarkan semua sesi login lama, pasang fotonya, lalu hapus file kiriman karena berisi data Anda:

```bash
sed -i '/enable the sandbox mode/d' /tmp/koste.sql
sudo mysql --default-character-set=utf8mb4 kasir_kafe < /tmp/koste.sql
sudo mysql kasir_kafe -e "DELETE FROM api_tokens; SELECT COUNT(*) AS jumlah_menu FROM menus"
sudo cp -r /tmp/koste-foto/. /var/www/koste/backend/uploads/menus/
sudo chown -R www-data:www-data /var/www/koste/backend/uploads
rm -r /tmp/koste.sql /tmp/koste-foto
```

Buat pengaturan khusus server dengan `sudo nano /var/www/koste/backend/config.local.php`. File ini menimpa nilai di `config.php` dan tidak tersentuh oleh `git pull`:

```php
<?php
return [
    'db' => [
        'host' => 'localhost',
        'user' => 'koste',
        'pass' => 'KATA_SANDI_DB',
    ],
    'cors_origin' => 'https://koste.my.id',
];
```

Batasi siapa yang bisa membacanya:

```bash
sudo chown root:www-data /var/www/koste/backend/config.local.php
sudo chmod 640 /var/www/koste/backend/config.local.php
```

### 3.7 Atur Nginx

Nginx tidak membaca `.htaccess`, jadi aturannya ditulis di sini. Hanya halaman aplikasi (termasuk ikon dan file PWA), API, dan foto menu yang bisa dibuka. File lain (kode, SQL, `.git`) dijawab 404.

**[VPS]** Buat file header keamanan dengan `sudo nano /etc/nginx/snippets/koste-keamanan.conf`:

```nginx
add_header X-Content-Type-Options "nosniff" always;
add_header X-Frame-Options "DENY" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Strict-Transport-Security "max-age=31536000" always;
```

Lalu buat pengaturan situsnya dengan `sudo nano /etc/nginx/sites-available/koste`. Baris `include` ditulis di setiap `location` karena Nginx tidak mewariskan header ke `location` yang punya `add_header` sendiri.

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name koste.my.id www.koste.my.id;

    root /var/www/koste;
    client_max_body_size 6M;

    access_log /var/log/nginx/koste-access.log;
    error_log /var/log/nginx/koste-error.log;

    # Halaman aplikasi
    location = / {
        include snippets/koste-keamanan.conf;
        add_header Cache-Control "no-cache";
        try_files /app/index.html =404;
    }

    # File aplikasi (PWA) dan ikon
    location ~ ^/(sw\.js|manifest\.json|icons/[a-z0-9-]+\.png)$ {
        include snippets/koste-keamanan.conf;
        root /var/www/koste/app;
        add_header Cache-Control "no-cache";
        try_files $uri =404;
    }

    # JS dan CSS hasil build; namanya berubah setiap build, jadi aman disimpan lama oleh browser
    location /assets/ {
        include snippets/koste-keamanan.conf;
        root /var/www/koste/app;
        add_header Cache-Control "public, max-age=31536000, immutable";
        try_files $uri =404;
    }

    # Foto menu
    location ~ ^/uploads/(menus/[a-z0-9]+\.(?:jpg|png|webp))$ {
        include snippets/koste-keamanan.conf;
        alias /var/www/koste/backend/uploads/$1;
    }

    # Semua permintaan API masuk ke satu file PHP
    location /api/ {
        include snippets/koste-keamanan.conf;
        include fastcgi_params;
        fastcgi_param SCRIPT_FILENAME /var/www/koste/backend/index.php;
        fastcgi_pass unix:/run/php/php-fpm.sock;
    }

    location / {
        return 404;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/koste /etc/nginx/sites-enabled/koste
sudo nginx -t                       # harus "syntax is ok" dan "test is successful"
sudo systemctl reload nginx
```

### 3.8 Pasang HTTPS

Wajib sebelum ada yang login, karena tanpa HTTPS kata sandi terkirim tanpa enkripsi.

**[VPS]**

```bash
sudo certbot --nginx --redirect -d koste.my.id -d www.koste.my.id
sudo certbot renew --dry-run        # memastikan perpanjangan otomatis berjalan
```

### 3.9 Periksa hasilnya

**[Windows]**

```powershell
curl.exe -s -o NUL -w "%{http_code}`n" https://koste.my.id/
curl.exe -s https://koste.my.id/api/me
curl.exe -s -o NUL -w "%{http_code}`n" https://koste.my.id/sw.js
curl.exe -s -o NUL -w "%{http_code}`n" https://koste.my.id/manifest.json
curl.exe -s -o NUL -w "%{http_code}`n" https://koste.my.id/backend/config.php
curl.exe -s -o NUL -w "%{http_code}`n" https://koste.my.id/.git/config
```

Hasil yang benar, berurutan: `200`, pesan `Silakan masuk dulu.`, `200`, `200`, `404`, dan `404`. Setelah itu buka **https://koste.my.id**, masuk, dan coba satu transaksi serta unggah satu foto menu.

Setelah online, pakai alamat ini saja untuk berjualan. Database lokal dan VPS terpisah dan tidak saling menyamakan data.

### 3.10 Cadangan otomatis setiap hari

**[VPS]** Buat file dengan `sudo nano /etc/cron.daily/koste-backup`:

```bash
#!/bin/sh
set -e
umask 077
DIR=/var/backups/koste
TGL=$(date +%F)
mkdir -p "$DIR"
mysqldump --single-transaction --no-tablespaces --default-character-set=utf8mb4 kasir_kafe > "$DIR/db-$TGL.sql"
gzip -f "$DIR/db-$TGL.sql"
tar -czf "$DIR/foto-$TGL.tar.gz" -C /var/www/koste/backend uploads
find "$DIR" -type f -mtime +14 -delete
```

```bash
sudo chmod +x /etc/cron.daily/koste-backup
sudo /etc/cron.daily/koste-backup && sudo ls -lh /var/backups/koste
```

Bila root MySQL Anda memakai kata sandi, cadangan otomatis perlu file `/root/.my.cnf` berisi baris `[client]`, `user=root`, dan `password=...`, lalu `sudo chmod 600 /root/.my.cnf`.

Cadangan disimpan 14 hari. Salin sesekali ke komputer Anda, supaya data tetap ada bila VPS-nya rusak. Untuk memulihkan database (isi yang sekarang akan tertimpa):

```bash
zcat /var/backups/koste/db-TANGGAL.sql.gz | sudo mysql --default-character-set=utf8mb4 kasir_kafe
```

### 3.11 Memperbarui aplikasi

**[Windows]** Setelah mengubah kode:

```powershell
cd "C:\xampp\htdocs\kasir-kafe 2"
npm --prefix frontend run build
git add .
git commit -m "Tulis perubahannya di sini"
git push
```

Jangan lewati `build`. Tanpa itu perubahan di folder `frontend/` tidak muncul, karena VPS hanya memakai isi folder `app/`.

**[VPS]**

```bash
sudo /etc/cron.daily/koste-backup
sudo git -C /var/www/koste fetch
sudo git -C /var/www/koste show origin/main:backend/database/pembaruan.sql | sudo mysql kasir_kafe
sudo git -C /var/www/koste pull --ff-only
```

Perubahan langsung aktif. Database, foto menu, dan `config.local.php` tidak tersentuh. Jangan mengubah kode langsung di VPS, karena `git pull` berikutnya bisa ditolak.

Bila versi baru bermasalah, kembali ke versi sebelumnya dengan `sudo git -C /var/www/koste reset --hard HEAD@{1}`.

Baris `pembaruan.sql` menambahkan tabel baru sebelum kode baru aktif. File itu aman dijalankan berulang kali. Mengimpor ulang `kasir_kafe.sql` tidak menambah kolom ke tabel yang sudah ada, dan malah memasukkan kembali data serta akun contoh.

### 3.12 Bila ada masalah

| Gejala | Penyebab yang paling sering |
|---|---|
| Muncul "Welcome to nginx" | File `koste` belum ditautkan ke `sites-enabled`, atau Nginx belum di-reload |
| 502 Bad Gateway | PHP-FPM mati, atau nama socket beda: cek `ls /run/php/` dan samakan `fastcgi_pass` |
| "Tidak bisa terhubung ke database" | Nama pengguna atau kata sandi di `config.local.php` tidak cocok |
| `Access denied for user 'root'@'localhost'` | Root MySQL memakai kata sandi: pakai `mysql -u root -p` |
| `Unknown command '\-'` saat impor | Perintah `sed` di langkah 3.6 terlewat |
| `Your password does not satisfy the current policy requirements` | Kata sandi database kurang kuat: tambah huruf besar, angka, dan simbol |
| Ikon tidak muncul atau aplikasi tidak bisa dipasang | Blok `File aplikasi (PWA)` belum ada di pengaturan Nginx (langkah 3.7), atau situs belum HTTPS |
| 413 saat mengunggah foto | `client_max_body_size` belum ada di pengaturan Nginx |
| Foto gagal disimpan di server | Folder `backend/uploads` bukan milik `www-data` |
| `Permission denied (publickey)` saat clone/pull | Deploy key belum ditambahkan di GitHub |
| "Terjadi kesalahan di server" saat membayar atau menyimpan, setelah pembaruan | `pembaruan.sql` belum dijalankan (langkah 3.11) |
| Certbot gagal | DNS belum mengarah ke VPS, atau port 80 tertutup |

Pesan kesalahan lengkap ada di log:

```bash
sudo tail -n 50 /var/log/nginx/koste-error.log
```

## Hak akses

- **Super Admin**: semua fitur — laporan laba & HPP (termasuk laporan bulanan dan ekspor Excel), catatan aktivitas, kelola bahan dan harga beli, koreksi stok, promo, setelan kafe, pengguna, serta semua hak Admin.
- **Admin**: kelola kategori dan menu (tambah/ubah/hapus, foto, resep, pilihan pembeli) **menambah** stok bahan, dan menghapus transaksi, serta semua hak Kasir. Tidak bisa membuka laporan.
- **Kasir**: berjualan (menu, tagihan, promo, pembayaran, struk), melihat stok, riwayat transaksi, dan mengubah transaksi (tidak bisa menghapus).

## Cara kerja penting

- **Harga dan stok dihitung ulang di server** saat checkout (`POST /api/orders`). Harga dari frontend tidak dipakai, jadi tidak bisa dimanipulasi.
- **Stok bahan dipotong dalam satu transaksi database** dengan penguncian baris, jadi dua kasir yang berjualan bersamaan tidak memakai stok yang sama. Kalau bahan kurang, transaksi ditolak dan stok tidak berubah.
- **Resep dan harga panas/dingin terpisah**: menu dengan suhu "Panas & dingin" punya dua resep, dan harga panasnya boleh berbeda. Stok, HPP, dan bahan yang dipotong mengikuti suhu yang dipesan.
- **Ukuran memengaruhi bahan**: bila menu punya pilihan ukuran, S memakai 75% resep dan L 125%.
- **HPP dicatat per item saat struk dicetak** (`order_items.unit_hpp`), sehingga laporan bulan lalu tidak berubah walaupun harga beli bahan naik.
- **Setiap perubahan stok bahan tercatat** di tabel `stock_movements` (terjual, restok, koreksi) dan bisa dilihat di formulir bahan.
- **Catatan aktivitas**: perubahan dan penghapusan transaksi, kategori, menu, harga, stok, bahan, promo, setelan, dan pengguna tercatat beserta pelaku dan perannya (Setelan → Catatan aktivitas, khusus Super Admin).
- **Permintaan bayar yang terkirim dua kali** (mis. internet putus lalu diulang) hanya menghasilkan satu struk.
- **Login berlaku 7 hari.** Salah kata sandi dibatasi 10 kali per menit per alamat IP dan 20 kali per 15 menit per akun. Mengganti kata sandi mengeluarkan perangkat lain.
- **HPP dan harga beli** hanya dikirim ke Super Admin.

## Daftar API

Semua endpoint diawali `/api` dan (kecuali login dan profile) butuh header `Authorization: Bearer <token>` serta `Accept: application/json`.

| Metode | Endpoint | Akses | Keterangan |
|---|---|---|---|
| POST | /login | umum | `{email, password}` → `{token, user}` |
| GET | /profile | umum | isi halaman profil: info kafe + menu aktif (tanpa resep, stok, dan HPP) |
| GET | /me · POST /logout | semua | profil / keluar |
| PUT | /me/password | semua | `{current_password, password}` ganti kata sandi sendiri |
| GET | /categories | semua | kategori menu |
| POST · PUT · DELETE | /categories · /categories/{id} | admin | kelola kategori (hanya yang kosong bisa dihapus) |
| GET | /menus | semua | menu + resep + porsi tersedia (+ HPP untuk super admin) |
| POST · PUT · DELETE | /menus · /menus/{id} | admin | kelola menu (resep wajib minimal 1 bahan) |
| POST · DELETE | /menus/{id}/image | admin | unggah (`image`, multipart, maks 4 MB) / hapus foto |
| GET | /ingredients | semua | stok bahan (+ harga beli untuk super admin) |
| POST · PUT · DELETE | /ingredients · /ingredients/{id} | super admin | kelola bahan |
| POST | /ingredients/{id}/adjust | admin | `{change: 500}`; super admin juga boleh nilai minus atau `{stock: 1200}` |
| GET | /ingredients/{id}/movements | super admin | 50 riwayat stok terakhir |
| GET | /promos | semua | daftar promo |
| POST · PUT · DELETE | /promos · /promos/{id} | super admin | kelola promo |
| GET | /orders?page=&from=&to= | semua | riwayat transaksi + ringkasan hari ini |
| GET | /orders/{id} | semua | detail struk |
| PUT · DELETE | /orders/{id} | semua · admin | ubah / hapus transaksi (stok bahan ikut disesuaikan) |
| POST | /orders | semua | checkout — lihat contoh di bawah |
| GET | /reports?from=&to= | super admin | ringkasan, grafik, rekap per hari, metode bayar, kasir, laba per menu, HPP per porsi |
| GET | /reports/orders?from=&to= | super admin | transaksi beserta item untuk ekspor Excel (maks. 93 hari) |
| GET · PUT | /settings | semua · super admin | nama kafe, alamat, pajak, catatan struk, isi halaman profil |
| GET · POST · DELETE | /users · /users/{id} | super admin | pengguna |
| PUT | /users/{id}/password | super admin | `{password}` atur ulang kata sandi pengguna lain |
| GET | /activities?role= | super admin | 100 catatan aktivitas terakhir, bisa disaring per peran |

Contoh checkout:

```json
POST /api/orders
{
  "items": [
    {"menu_id": 1, "qty": 2, "mood": "cold", "size": "L", "sugar": 50, "ice": 30, "note": "tanpa whipped cream"},
    {"menu_id": 12, "qty": 1}
  ],
  "promo_id": 1,
  "payment_method": "Tunai",
  "cash_received": 150000,
  "customer_name": "Budi",
  "request_id": "32 digit heksadesimal acak, opsional; permintaan dengan kode yang sama tidak dibuat dua kali"
}
```

## Catatan

- Menu, harga, bahan, harga beli, dan promo bawaan hanyalah contoh. Ubah lewat aplikasi.
- Tombol **Cetak** pada struk memakai dialog cetak browser. Tampilannya disesuaikan untuk printer struk 58 mm.
- Untuk dipakai sungguhan, ikuti panduan deploy di atas dan biarkan `debug` tetap `false`.
- Pesan kesalahan server dicatat di log Apache (`C:\xampp\apache\logs\error.log`), atau di server `/var/log/nginx/koste-error.log`.
