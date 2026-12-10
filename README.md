# 💰 Sistem Penggajian — PT BPRS Mitra Agro Usaha

[![License: Proprietary](https://img.shields.io/badge/License-Proprietary-red.svg)](LICENSE)
[![Laravel](https://img.shields.io/badge/Laravel-12-FF2D20?logo=laravel&logoColor=white)](https://laravel.com)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://reactjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Flutter](https://img.shields.io/badge/Flutter-3.0-02569B?logo=flutter&logoColor=white)](https://flutter.dev)

> **Sistem penggajian SaaS offline-first** untuk bank/lembaga keuangan — lengkap dengan perhitungan gaji, PPh 21, BPJS, THR, lembur, insentif, dan audit hash-chain.

---

## 📸 Preview

| | |
|---|---|
| ![Landing](screenshots/01-landing.png) | ![Dashboard](screenshots/03-dashboard.png) |
| **Landing Page** | **Dashboard** |

| | |
|---|---|
| ![Slip Gaji](screenshots/13-slip-gaji.png) | ![Grade Gaji](screenshots/06-grade-gaji.png) |
| **Slip Gaji** | **Grade Gaji** |

---

## ✨ Fitur Utama

### 💼 Modul Penggajian
- **Payroll Generator** — Generate gaji massal, publish, approval berjenjang
- **Slip Gaji PDF** — Cetak slip gaji dengan template profesional
- **Grade Gaji** — Skala gaji, komponen penghasilan/potongan, formula
- **Salary Planning** — Perencanaan kenaikan gaji berkala

### 📊 Pajak & BPJS
- **PPh 21 TER** — Perhitungan pajak otomatis dengan TER 2024
- **BPJS Kesehatan & Ketenagakerjaan** — Hitung, approval, riwayat
- **THR** — Tunjangan hari raya dengan konfigurasi fleksibel

### ⏰ Kehadiran & Insentif
- **Lembur & Overtime** — Detail lembur, approval, perhitungan
- **Insentif Produktivitas** — Absensi + insentif berbasis produktivitas
- **Insentif Deposito** — Insentif tambahan dengan formula khusus

### 👥 Manajemen Pegawai
- **Data Pegawai** — CRUD lengkap dengan riwayat karir
- **Riwayat** — Pendidikan, pelatihan, promosi, mutasi, SP, dll
- **Mapping Grade** — Hubungkan grade dengan jabatan

### 🔐 Keamanan (Hardened v4.0)
- **Offline-First** — Tidak membutuhkan Internet
- **Argon2id + MFA** — Password hashing kuat + 2FA
- **Session Management** — Maks 2 sesi, idle 15 menit, absolut 8 jam
- **Audit Hash-Chain** — Tamper-evident, 240+ log, verify PASS
- **Geo-Fence** — Batasi approve/pay di lokasi kantor
- **Zero Trust** — Network + Identity + Session + Role + Permission + Audit

### 🛡️ 17 Role Akses
Super Admin, Direktur Utama/Operasional/Bisnis, Kepala Divisi/Cabang/Kantor Kas, Supervisor, Accounting, Finance, Auditor Internal, SPI, HRD, SDI, IT Administrator, Pegawai

---

## 🛠️ Tech Stack

| Layer | Teknologi |
|-------|-----------|
| **Backend** | Laravel 12, PHP 8.2+, SQLite/MySQL |
| **Frontend Web** | React 18, TypeScript, Vite 5, React Router 6 |
| **Frontend Mobile** | Flutter 3.0 |
| **PDF** | DomPDF (backend), jsPDF (frontend) |
| **Export** | XLSX, CSV |
| **Auth** | Laravel Sanctum, MFA TOTP, Argon2id |

---

## 🚀 Instalasi

### Prasyarat
- PHP 8.2+
- Composer
- Node.js 18+
- Git

### 1. Clone Repository

```bash
git clone https://github.com/galng/penggajian.git
cd penggajian
```

### 2. Backend (Laravel)

```bash
cd backend

# Install dependencies
composer install

# Konfigurasi environment
cp .env.example .env
php artisan key:generate

# Setup database
php artisan migrate --seed

# Jalankan server
php artisan serve --port=8080
```

### 3. Frontend Web (React)

```bash
cd ../frontend-web

# Install dependencies
npm install

# Jalankan development server
npm run dev
```

### 4. Akses Aplikasi

| URL | Deskripsi |
|-----|-----------|
| `http://localhost:3000` | Frontend (React) |
| `http://localhost:8080` | Backend API (Laravel) |
| `http://localhost:3000/login` | Halaman Login |

---

## 📸 Screenshot Lengkap (54 Halaman)

### Halaman Utama (20)
| # | Halaman | # | Halaman |
|---|---------|---|---------|
| 01 | Landing Page | 11 | Lembur |
| 02 | Login | 12 | Insentif |
| 03 | Dashboard | 13 | Slip Gaji |
| 04 | Gaji | 14 | Pinjaman |
| 05 | Pegawai | 15 | Lainnya |
| 06 | Grade Gaji | 16 | PIN Setup |
| 07 | PPh 21 | 17 | 2FA Setup |
| 08 | THR | 18 | Sesi |
| 09 | BPJS | 19 | Audit Log |
| 10 | Produktivitas | 20 | Profil |

### Sub-Halaman Grade Gaji (13)
| # | Halaman | # | Halaman |
|---|---------|---|---------|
| 06a | Grade Pegawai | 06h | Simulasi Payroll |
| 06b | Struktur Gaji | 06i | Mapping Grade |
| 06c | Komponen Penghasilan | 06j | Benefit Pegawai |
| 06d | Komponen Potongan | 06k | Approval Gaji |
| 06e | Formula Perhitungan | 06l | Salary Planning |
| 06f | Kenaikan Gaji | 06m | Dashboard Grade |
| 06g | Histori Gaji | | |

### Sub-Halaman BPJS (8)
| # | Halaman | # | Halaman |
|---|---------|---|---------|
| 09a | Data BPJS | 09e | Import BPJS |
| 09b | Perhitungan BPJS | 09f | Approval BPJS |
| 09c | Detail BPJS | 09g | Riwayat BPJS |
| 09d | Export BPJS | 09h | Setting BPJS |

### Sub-Halaman Lainnya (5)
| # | Halaman |
|---|---------|
| 15a | Pengaturan Sistem |
| 15b | Landing Page Editor |
| 15c | Manajemen Pengguna |
| 15d | Audit Log |
| 15e | Hak Akses Role |

### Detail Pegawai (5)
| # | Halaman |
|---|---------|
| 05a | Detail Pegawai |
| 05b | Alamat |
| 05c | Kepegawaian |
| 05d | Organisasi |
| 05e | Rekening |

---

## 📁 Struktur Proyek

```
penggajian/
├── backend/                  # Laravel 12 API
│   ├── app/
│   │   ├── Http/Controllers/ # API Controllers
│   │   ├── Models/           # Eloquent Models
│   │   ├── Services/         # Business Logic
│   │   └── Middleware/        # Security Middleware
│   ├── database/
│   │   ├── migrations/       # Database Migrations
│   │   └── seeders/          # Data Seeders
│   └── routes/
│       └── api.php           # API Routes
│
├── frontend-web/             # React 18 + Vite
│   └── src/
│       ├── pages/            # Halaman (20+)
│       ├── components/       # Komponen UI
│       ├── contexts/         # Auth Context
│       ├── hooks/            # Custom Hooks
│       └── services/         # API Service
│
├── frontend/                 # Flutter (Mobile)
│   └── lib/
│       ├── screens/          # Mobile Screens
│       ├── models/           # Data Models
│       ├── providers/        # State Management
│       └── services/         # API Services
│
├── screenshots/              # 54 Screenshot PNG
├── LICENSE                   # Lisensi Proprietary
└── README.md                 # Dokumentasi
```

---

## 🔐 Keamanan

### Multi-Layer Security
1. **Network Layer** — LAN Only, Geo-Fence, Firewall
2. **Identity Layer** — Argon2id, MFA TOTP, Password Policy
3. **Session Layer** — Max 2 sessions, Idle timeout, Absolute timeout
4. **Authorization Layer** — 17 roles, 11 permission flags, Menu-based
5. **Audit Layer** — Hash-chain, Tamper-evident, Immutable logs

### Compliance
- ✅ UU PDP Indonesia (Perlindungan Data Pribadi)
- ✅ UU ITE (Informasi dan Transaksi Elektronik)
- ✅ Standar Audit Internal (SIEM ready)
- ✅ OJK Guidelines (untuk lembaga keuangan)

---

## 📄 Dokumentasi

Dokumentasi lengkap tersedia secara lokal:

| Dokumen | Deskripsi |
|---------|-----------|
| `BLUEPRINT_SISTEM_PENGGAJIAN.md` | Blueprint arsitektur sistem |
| `KEAMANAN_LOGIN.md` | Dokumen keamanan login v4.0 |
| `SOP_AUDIT_PENGGUNAAN_SISTEM.md` | SOP audit penggunaan |
| `PERENCANAAN_OTOMATISASI.md` | Rencana otomatisasi |
| `TAHAPAN_EKSEKUSI.md` | Tahapan eksekusi |
| `LICENSE-ACTIVATION-TUTORIAL.md` | Tutorial aktivasi lisensi |

---

## 📝 Lisensi

### Proprietary License — All Rights Reserved

Peranti lunak ini dilindungi oleh **Hak Cipta** dan **Paten** berdasarkan hukum Republik Indonesia.

**TIDAK BOLEH** untuk:
- ❌ Mengubah, mengedit, memodifikasi kode sumber
- ❌ Mendistribusikan, menjual, atau menyewakan
- ❌ Membuat salinan untuk pihak lain
- ❌ Menghilangkan hak cipta/paten

**BOLEH** untuk:
- ✅ Menjalankan untuk keperluan internal
- ✅ Melihat dan menggunakan fitur
- ✅ Mencetak/mengekspor data

Lihat [LICENSE](LICENSE) untuk detail lengkap.

> **Untuk mendapatkan lisensi resmi**, hubungi:
> - 📧 Email: pangestugalang109@gmail.com
> - 🐙 GitHub: [galng](https://github.com/galng)

---

## 🤝 Support

| Channel | Info |
|---------|------|
| 📧 Email | pangestugalang109@gmail.com |
| 🐙 GitHub | [@galng](https://github.com/galng) |
| 🐛 Issues | [GitHub Issues](https://github.com/galng/penggajian/issues) |
| 📖 Docs | Lihat bagian Dokumentasi |

---

## 📊 Statistik

| Metric | Value |
|--------|-------|
| **Total Halaman** | 54 screenshot |
| **Backend Files** | 200+ PHP files |
| **Frontend Files** | 80+ TS/TSX files |
| **Database Tables** | 60+ migrations |
| **API Endpoints** | 150+ routes |
| **Roles** | 17 role akses |
| **Permissions** | 11 permission flags |

---

**Copyright © 2026 — Galang Pangestu — PT BPRS Mitra Agro Usaha**
**All Rights Reserved — Protected by Indonesian Copyright & Patent Law**
