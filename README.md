# Sistem Penggajian — PT BPRS Mitra Agro Usaha

Sistem penggajian SaaS offline-first untuk bank, dengan fitur lengkap: perhitungan gaji, PPh 21, BPJS, THR, lembur, insentif, dan audit hash-chain.

## 🏗️ Arsitektur

```
penggajian/
├── backend/          # Laravel 12 API (PHP 8.2+)
├── frontend-web/     # React 18 + Vite + TypeScript (Web)
├── frontend/         # Flutter (Mobile)
└── screenshots/      # Screenshot semua halaman
```

## 🚀 Instalasi

### Backend (Laravel)

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
php artisan serve --port=8080
```

### Frontend Web (React)

```bash
cd frontend-web
npm install
npm run dev
```

Frontend berjalan di `http://localhost:3000` dan proxy `/api` ke `http://localhost:8080`.

## 📸 Screenshot

| Halaman | Deskripsi |
|---------|-----------|
| Landing Page | Halaman utama dengan overview fitur |
| Login | Form login dengan MFA support |
| Dashboard | Ringkasan data penggajian |
| Gaji | Kelola data gaji pegawai |
| Pegawai | Data master pegawai |
| Grade Gaji | Skala dan grade gaji |
| PPh 21 | Perhitungan pajak penghasilan |
| THR | Tunjangan hari raya |
| BPJS | Kelola BPJS kesehatan & ketenagakerjaan |
| Produktivitas | Insentif produktivitas |
| Lembur | Data lembur & overtime |
| Insentif | Insentif tambahan |
| Slip Gaji | Cetak slip gaji |
| Pinjaman | Kelola pinjaman pegawai |
| Lainnya | Pengaturan tambahan |
| PIN Setup | Setup PIN transaksi |
| 2FA Setup | Setup two-factor authentication |
| Sesi | Kelola sesi aktif |
| Audit Log | Log audit sistem |
| Profil | Profil pengguna |

## 🔐 Keamanan

- **Offline-first**: Tidak membutuhkan Internet
- **Argon2id + MFA**: Password hashing kuat + Multi-Factor Authentication
- **Sesi ketat**: Maks 2 sesi, idle 15 menit, absolut 8 jam
- **Audit hash-chain**: Tamper-evident, 240+ log, verify PASS
- **Zero Trust**: Setiap request diperiksa Network + Identity + Session + Role + Permission + Audit

## 👥 Role Akses (17 role)

| Role | Akses |
|------|-------|
| Super Administrator | Full akses |
| Direktur Utama | Approve & Pay |
| Direktur Operasional | Approval operasional |
| Direktur Bisnis | Approval bisnis |
| Kepala Divisi | Verifikasi |
| Kepala Cabang | Verifikasi cabang |
| Supervisor | Verifikasi tim |
| Accounting | Generate payroll |
| Finance | Generate & approve |
| Auditor Internal | Audit log |
| SPI | Audit & verifikasi |
| HRD | Kelola pegawai |
| SDI | Kelola data |
| IT Administrator | Kelola sistem |
| Pegawai | Slip gaji saja |

## 🛠️ Tech Stack

### Backend
- Laravel 12
- PHP 8.2+
- SQLite / MySQL
- Sanctum (API tokens)
- DomPDF (cetak slip gaji)

### Frontend Web
- React 18
- TypeScript
- Vite 5
- React Router 6
- Axios
- Lucide React (icons)
- jsPDF + jspdf-autotable (export PDF)
- XLSX (export Excel)

### Mobile
- Flutter

## 📄 Dokumentasi

- [BLUEPRINT_SISTEM_PENGGAJIAN.md](BLUEPRINT_SISTEM_PENGGAJIAN.md) - Blueprint sistem
- [KEAMANAN_LOGIN.md](KEAMANAN_LOGIN.md) - Dokumen keamanan login
- [SOP_AUDIT_PENGGUNAAN_SISTEM.md](SOP_AUDIT_PENGGUNAAN_SISTEM.md) - SOP audit
- [PERENCANAAN_OTOMATISASI.md](PERENCANAAN_OTOMATISASI.md) - Rencana otomatisasi
- [TAHAPAN_EKSEKUSI.md](TAHAPAN_EKSEKUSI.md) - Tahapan eksekusi

## 📝 License

MIT License
