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

## 📸 Screenshot (54 Halaman)

### Halaman Utama
| # | Halaman | Deskripsi |
|---|---------|-----------|
| 01 | Landing Page | Halaman utama dengan overview fitur |
| 02 | Login | Form login dengan MFA support |
| 03 | Dashboard | Ringkasan data penggajian |
| 04 | Gaji | Kelola data gaji pegawai |
| 05 | Pegawai | Data master pegawai |
| 06 | Grade Gaji | Skala dan grade gaji |
| 07 | PPh 21 | Perhitungan pajak penghasilan |
| 08 | THR | Tunjangan hari raya |
| 09 | BPJS | Kelola BPJS kesehatan & ketenagakerjaan |
| 10 | Produktivitas | Insentif produktivitas |
| 11 | Lembur | Data lembur & overtime |
| 12 | Insentif | Insentif tambahan |
| 13 | Slip Gaji | Cetak slip gaji |
| 14 | Pinjaman | Kelola pinjaman pegawai |
| 15 | Lainnya | Pengaturan sistem |
| 16 | PIN Setup | Setup PIN transaksi |
| 17 | 2FA Setup | Setup two-factor authentication |
| 18 | Sesi | Kelola sesi aktif |
| 19 | Audit Log | Log audit sistem |
| 20 | Profil | Profil pengguna |

### Sub-Halaman Grade Gaji
| # | Halaman |
|---|---------|
| 06a | Grade Pegawai |
| 06b | Struktur Gaji |
| 06c | Komponen Penghasilan |
| 06d | Komponen Potongan |
| 06e | Formula Perhitungan |
| 06f | Kenaikan Gaji |
| 06g | Histori Gaji |
| 06h | Simulasi Payroll |
| 06i | Mapping Grade - Jabatan |
| 06j | Benefit Pegawai |
| 06k | Approval Gaji |
| 06l | Salary Planning |
| 06m | Dashboard Grade |

### Sub-Halaman BPJS
| # | Halaman |
|---|---------|
| 09a | Data BPJS |
| 09b | Perhitungan BPJS |
| 09c | Detail BPJS |
| 09d | Export BPJS |
| 09e | Import BPJS |
| 09f | Approval BPJS |
| 09g | Riwayat BPJS |
| 09h | Setting BPJS |

### Sub-Halaman Lainnya
| # | Halaman |
|---|---------|
| 15a | Pengaturan Sistem |
| 15b | Landing Page Editor |
| 15c | Manajemen Pengguna |
| 15d | Audit Log |
| 15e | Hak Akses Role |

### Detail Pegawai
| # | Halaman |
|---|---------|
| 05a | Detail Pegawai |
| 05b | Alamat |
| 05c | Kepegawaian |
| 05d | Organisasi |
| 05e | Rekening |

### Tab Lainnya
| # | Halaman |
|---|---------|
| 07a | PPh 21 Setting |
| 10a | Produktivitas Absensi |
| 10b | Produktivitas Insentif |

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

## 📝 Lisensi

Peranti lunak ini dilindungi oleh **Hak Cipta** dan **Paten** berdasarkan
hukum Republik Indonesia.

**TIDAK BOLEH** diubah, diganti, diedit, dimodifikasi, didistribusikan,
dijual, atau dimanipulasi dalam bentuk apa pun tanpa izin tertulis dari
pemilik hak cipta.

Lihat [LICENSE](LICENSE) untuk detail lengkap.

**Copyright © 2026 — Galang Pangestu — PT BPRS Mitra Agro Usaha**
**All Rights Reserved**
