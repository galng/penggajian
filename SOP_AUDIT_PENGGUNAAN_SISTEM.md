# SOP AUDIT PENGGUNAAN SISTEM PENGGAJIAN
## PT BPRS Mitra Agro Usaha

**Versi:** 2.0 — **DOKUMEN LENGKAP** (SOP Penggunaan untuk Audit + Blueprint Arsitektur)  
**Tanggal:** Agustus 2026  
**Basis Analisis:** Kode sumber aktual (`backend` Laravel 12 + `frontend-web` React 18 + `frontend` Flutter mobile)  
**Revisi v2.0:** Penggabungan menyeluruh isi `BLUEPRINT_SISTEM_PENGGAJIAN.md` ke dalam dokumen ini sehingga menjadi **satu dokumen tunggal versi lengkap**, terbagi dua bagian:
- **BAGIAN I — SOP PENGGUNAAN UNTUK AUDIT (§1–§11):** seluruh peran, menu, alur login–logout, approval 3 tahap, audit trail, matriks akses, alur payroll end-to-end, troubleshooting, lampiran API.
- **BAGIAN II — BLUEPRINT ARSITEKTUR LENGKAP (§12–§21):** struktur direktori, arsitektur high-level, model data & relasi (60+ model), skema database utama, detail middleware keamanan, settings & konfigurasi (termasuk Period Lock & backlog Fase 2), arsitektur frontend React, aplikasi mobile Flutter, deployment & lingkungan, potensi kelemahan + rekomendasi audit, serta riwayat versi dokumen & pemetaan rilis aplikasi.

Perbaikan fungsional pada revisi v1.4 (modul BPJS: tombol **Setujui/Tolak** di Pending Approval kini tampil karena role dibaca dari `usePermission().role`; opsi **Dasar Perhitungan** konsisten frontend↔backend via `BpjsController@resolveDasar`; tab **Komponen Gaji** sebagai dasar hitung opsi "Custom"; **Pembulatan** aktif di backend; **Rumus Perhitungan** dinamis; Setting Modul terintegrasi per halaman — §5.13) tetap berlaku dan dirangkum di §21.

**Tujuan:** Dokumen tunggal sebagai panduan teknis **penggunaan sistem untuk audit** sekaligus **acuan arsitektur (blueprint)** lengkap — mencakup seluruh peran, menu, alur bisnis, struktur data, keamanan, konfigurasi, dan deployment dari login hingga logout.

---

# DAFTAR ISI

## BAGIAN I — SOP PENGGUNAAN UNTUK AUDIT

1. [Pendahuluan & Arsitektur Sistem](#1-pendahuluan--arsitektur-sistem)
2. [Daftar Role & Tanggung Jawab](#2-daftar-role--tanggung-jawab)
3. [Alur Login](#3-alur-login)
4. [Navigasi Menu & Struktur Sidebar](#4-navigasi-menu--struktur-sidebar)
5. [Panduan Per Menu](#5-panduan-per-menu)
   - 5.1 Dashboard
   - 5.2 Data Pegawai
   - 5.3 Setting Grade Gaji
   - 5.4 Semua Gaji (Salary Group)
   - 5.5 PPh 21
   - 5.6 THR
   - 5.7 BPJS
   - 5.8 Produktivitas (Absensi + Insentif)
   - 5.9 Detail Lembur
   - 5.10 Insentif Deposito
   - 5.11 Slip Gaji
   - 5.12 Pinjaman
   - 5.13 Setting Modul (terintegrasi per halaman)
   - 5.14 Audit Log
   - 5.15 Setting System
   - 5.16 PIN Setup
   - 5.17 Profil
6. [Alur Approval 3 Tahap](#6-alur-approval-3-tahap)
7. [Sistem Audit Trail](#7-sistem-audit-trail)
8. [Matriks Akses Lengkap](#8-matriks-akses-lengkap)
9. [Alur Generate Payroll End-to-End](#9-alur-generate-payroll-end-to-end)
10. [Pemecahan Masalah Umum](#10-pemecahan-masalah-umum)
11. [Lampiran: API Endpoints per Role](#11-lampiran-api-endpoints-per-role)

## BAGIAN II — BLUEPRINT ARSITEKTUR LENGKAP

12. [Struktur Direktori & Arsitektur High-Level](#12-struktur-direktori--arsitektur-high-level)
13. [Model Data & Relasi (60+ Model)](#13-model-data--relasi-60-model)
14. [Skema Database (Tabel Utama)](#14-skema-database-tabel-utama)
15. [Detail Middleware & Keamanan Backend](#15-detail-middleware--keamanan-backend)
16. [Settings & Konfigurasi Sistem](#16-settings--konfigurasi-sistem)
17. [Arsitektur Frontend React Web](#17-arsitektur-frontend-react-web)
18. [Aplikasi Mobile Flutter](#18-aplikasi-mobile-flutter)
19. [Deployment & Lingkungan](#19-deployment--lingkungan)
20. [Potensi Kelemahan & Rekomendasi Audit](#20-potensi-kelemahan--rekomendasi-audit)
21. [Riwayat Versi Dokumen & Pemetaan Rilis Aplikasi](#21-riwayat-versi-dokumen--pemetaan-rilis-aplikasi)

---

# 1. PENDAHULUAN & ARSITEKTUR SISTEM

## 1.1 Stack Teknologi

| Layer | Teknologi | Versi |
|-------|-----------|-------|
| Frontend Web | React + TypeScript + Vite | 18.x / 6.x / 5.x |
| Backend API | Laravel | 12.x |
| PHP | PHP | ≥ 8.2 |
| Database | MySQL / MariaDB | - |
| Auth | Laravel Sanctum | token-based, 24h expiry |
| PDF | DomPDF (backend) + jsPDF (frontend) | - |
| Aplikasi Mobile | Flutter (Dart) | - |
| UI | Custom CSS (no framework) | - |

## 1.2 Arsitektur Keamanan (4 Layer)

```
LAYER 1: Frontend Routing (App.tsx)
  → ProtectedRoute: cek token
  → RoleRoute: cek role user terhadap allowedRoles per route
  → Redirect ke /dashboard jika role tidak sesuai

LAYER 2: Menu Visibility (MainLayout.tsx)
  → hasMenu('xxx') → render/tidak menu di sidebar
  → can('canVerify') → tombol approval dll
  → HANYA UI, backend tetap proteksi

LAYER 3: Backend Middleware (api.php)
  → auth:sanctum → autentikasi token
  → role:xxx,yyy → otorisasi role
  → scope-pegawai → filter data pegawai
  → geo-fence → verifikasi GPS

LAYER 4: Controller Trait
  → ScopesPegawaiData::denyIfNotOwnData()
  → Role pegawai hanya bisa lihat data sendiri
```

## 1.3 Struktur URL API

Semua request API menggunakan base URL `/api` dengan prefix:
- **Public:** `/api/login`, `/api/landing-content`, `/api/settings`, `/api/payrolls/slip/verify`
- **Authenticated:** `/api/...` (dengan Bearer token di header)
- **Admin Write:** `/api/...` (role: super_administrator, hrd, sdi, accounting, finance, hrd_administrator)

---

# 2. DAFTAR ROLE & TANGGUNG JAWAB

## 2.1 Tabel Role

| No | Role Key | Label | Level | Fungsi Utama |
|----|----------|-------|-------|-------------|
| 1 | `pegawai` | Pegawai | 0 | Melihat slip gaji sendiri, data profil |
| 2 | `kepala_kantor_kas` | Kepala Kantor Kas | 1 | Verifikasi data di level KKK |
| 3 | `supervisor` | Supervisor | 2 | Input absensi, lembur; verifikasi data |
| 4 | `kepala_cabang` | Kepala Cabang | 3 | Verifikasi data, akses pinjaman & gaji |
| 5 | `kepala_divisi` | Kepala Divisi | 4 | Verifikasi data, akses lembur & produktivitas |
| 6 | `hrd` | HRD | 5 | Kelola data pegawai, grade gaji, komponen |
| 7 | `sdi` | SDI | 6 | Kelola data pegawai, grade gaji, komponen |
| 8 | `accounting` | Accounting | 7 | Input gaji, PPh21, BPJS, THR, pinjaman; generate payroll |
| 9 | `finance` | Finance | 8 | Input insentif, pinjaman; akses semua data keuangan |
| 10 | `auditor_internal` | Auditor Internal | 9 | View-only untuk audit data payroll |
| 11 | `spi` | SPI | 10 | View-only untuk audit data payroll |
| 12 | `it_administrator` | IT Administrator | 11 | Kelola user, setting sistem, audit log |
| 13 | `direktur_operasional` | Direktur Operasional | 12 | Verifikasi, approve, pay; akses operasional |
| 14 | `direktur_bisnis` | Direktur Bisnis | 13 | Verifikasi, approve, pay; akses insentif |
| 15 | `direktur_utama` | Direktur Utama | 14 | Verifikasi, approve, pay; akses penuh view |
| 16 | `komisaris` | Komisaris | 15 | View dashboard hanya |
| 17 | `super_administrator` | Super Administrator | 16 | Akses penuh semua fitur |

## 2.2 Permission Flags

| Flag | Fungsi | Role yang Memiliki |
|------|--------|--------------------|
| `canVerify` | Verifikasi data tahap 1 | super_administrator, direktur_utama, direktur_operasional, direktur_bisnis, kepala_divisi, kepala_cabang, supervisor |
| `canApprove` | Menyetujui data tahap 2 | super_administrator, direktur_utama, direktur_operasional, direktur_bisnis |
| `canPay` | Pembayaran payroll tahap 3 | super_administrator, direktur_utama, direktur_operasional, direktur_bisnis |
| `canCrud` | CRUD data operasional | super_administrator, hrd, sdi, accounting, finance, it_administrator |
| `canDelete` | Hapus data | super_administrator, hrd, sdi, accounting, finance, it_administrator |
| `canPublish` | Publikasi massal slip | super_administrator, direktur_utama |
| `canGenerate` | Generate data periodik | super_administrator, accounting, finance |
| `canManageUsers` | Kelola user | super_administrator, it_administrator |
| `canManageSettings` | Ubah pengaturan sistem | super_administrator, it_administrator |
| `canExport` | Ekspor Excel/PDF | Semua kecuali komisaris |
| `canPrint` | Cetak slip gaji | Semua role |

---

# 3. ALUR LOGIN

## 3.1 Halaman Login

**URL:** `/login`  
**Komponen:** `LoginPage.tsx`  
**API:** `POST /api/login`

### Langkah-langkah:

1. **Buka browser** dan akses URL aplikasi (default: `http://localhost:3000`)
2. **Halaman landing** akan tampil jika belum login. Klik tombol "Login" atau akses `/login`
3. **Masukkan Email** — Format email sesuai akun (contoh: `admin@penggajian.com`)
4. **Masukkan Password** — Password yang didaftarkan
5. **Toggle Tampilkan/Sembunyikan** — Klik ikon mata untuk melihat password
6. **Klik tombol "Login"** — Tombol akan disable + teks "Memproses..." selama request
7. **Validasi frontend:**
   - Email tidak boleh kosong
   - Password tidak boleh kosong
8. **Proses backend:**
   - `AuthController@login` memvalidasi credentials
   - Session pruning (hapus token expired)
   - Generate token baru (masa berlaku 24 jam)
   - Return data user + `role_permissions`
9. **Jika sukses:** Token disimpan di `localStorage('auth_token')`, user redirect ke `/dashboard`
10. **Jika gagal:** Muncul pesan error merah di form

### Error yang Mungkin Terjadi:

| Error | Penyebab | Solusi |
|-------|----------|--------|
| "Email tidak boleh kosong" | Field email kosong | Isi email |
| "Password tidak boleh kosong" | Field password kosong | Isi password |
| "Login gagal. Periksa email dan password." | Email/password salah | Reset password atau hubungi IT |
| 401 Unauthorized | Token expired/not found | Login ulang |
| "Tidak dapat terhubung ke server" | Server down / no internet | Periksa koneksi |

## 3.2 Session Management

- Setiap login menghasilkan token baru (token lama tetap valid kecuali di-revoke)
- Maksimal session per user: 3 (konfigurasi di Settings)
- **Lihat session aktif:** `GET /api/sessions` (di halaman Profil)
- **Revoke session:** `DELETE /api/sessions/{tokenId}`
- **Logout dari semua device:** `POST /api/logout-all`
- **Token expired otomatis:** 24 jam setelah login

## 3.3 Alur Logout

1. Klik tombol **"Logout"** di sidebar bagian bawah (atau di menu Profil)
2. Sistem memanggil `POST /api/logout`
3. Token di-revoke di backend
4. `localStorage` dibersihkan (`auth_token`, `auth_user`)
5. User redirect ke halaman landing `/`

---

# 4. NAVIGASI MENU & STRUKTUR SIDEBAR

## 4.1 Struktur Sidebar

```
┌─────────────────────────────────────┐
│ [LOGO PERUSAHAAN]                   │
├─────────────────────────────────────┤
│ 📊 Dashboard              ← SEMUA ROLE    │
├─────────────────────────────────────┤
│ 💼 MODUL PENGGAJIAN  (collapsible)  │
│  ├─ 📄 PPh 21                       │
│  ├─ 🎁 THR                          │
│  ├─ 🏥 BPJS                         │
│  ├─ 📊 Absensi+Insentif             │
│  ├─ ⏰ Detail Lembur                │
│  ├─ 💰 Insentif Deposito            │
│  ├─ 💳 Pinjaman                     │
│  ├─ 📋 Semua Gaji                   │
│  └─ 📜 Slip Gaji                    │
├─────────────────────────────────────┤
│ 👥 Data Pegawai                     │
│ 📊 Setting Grade Gaji               │
│ 🔍 Audit Log                        │
│ ⚙️ Setting System                   │
├─────────────────────────────────────┤
│ 👤 Profil                           │
│ 🔐 PIN Setup                        │
│ 🚪 Logout                           │
└─────────────────────────────────────┘

> Catatan: urutan sesuai `MainLayout.tsx`. Menu "Setting Penggajian" lama sudah dihapus dari sidebar — setting per modul kini menjadi tab di halaman masing-masing (lihat §5.13).
```

## 4.2 Visibility per Role

Menu yang tampil di sidebar tergantung `hasMenu(menuKey)` yang didefinisikan di `usePermission.ts`:

| Menu | super_admin | dir_utama | dir_ops | dir_bisnis | komisaris | hrd | sdi | accounting | finance | ka_div | ka_cab | ka_kas | supervisor | auditor | spi | it_admin | pegawai |
|------|-------------|-----------|---------|------------|-----------|-----|-----|------------|---------|--------|--------|--------|------------|---------|-----|----------|---------|
| Dashboard | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Semua Gaji | ✅ | ✅ | ✅ | ✅ | - | - | - | ✅ | ✅ | ✅ | ✅ | - | ✅ | ✅ | ✅ | - | - |
| PPh 21 | ✅ | ✅ | - | - | - | - | - | ✅ | ✅ | - | - | - | - | ✅ | ✅ | - | - |
| THR | ✅ | ✅ | - | - | - | - | - | ✅ | ✅ | - | - | - | - | ✅ | ✅ | - | - |
| BPJS | ✅ | ✅ | ✅ | - | - | - | - | ✅ | ✅ | - | - | - | - | ✅ | ✅ | - | - |
| Absensi+Insentif | ✅ | ✅ | ✅ | ✅ | - | - | - | - | - | ✅ | - | - | - | - | - | - | - |
| Detail Lembur | ✅ | ✅ | ✅ | - | - | - | - | - | - | ✅ | - | - | ✅ | - | - | - | - |
| Insentif Deposito | ✅ | ✅ | - | ✅ | - | - | - | - | ✅ | - | - | - | - | - | - | - | - |
| Slip Gaji | ✅ | ✅ | ✅ | ✅ | - | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Pinjaman | ✅ | ✅ | ✅ | - | - | - | - | ✅ | ✅ | - | ✅ | - | - | - | - | - | - |
| Data Pegawai | ✅ | ✅ | ✅ | ✅ | - | ✅ | ✅ | - | - | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | - |
| Setting Grade Gaji | ✅ | ✅ | - | - | - | ✅ | ✅ | - | - | - | - | - | - | - | - | - | - |
| Audit Log | ✅ | ✅ | - | - | - | - | - | - | - | - | - | - | - | ✅ | ✅ | ✅ | - |
| Setting System | ✅ | - | - | - | - | - | - | - | - | - | - | - | - | - | - | ✅ | - |

---

# 5. PANDUAN PER MENU

## 5.1 DASHBOARD (`/dashboard`)

**Komponen:** `DashboardPage.tsx`  
**Akses:** SEMUA ROLE

### Tampilan

Dashboard menampilkan ringkasan data dalam bentuk kartu statistik, grafik, dan tabel.

### Data yang Ditampilkan

| Bagian | Konten | Sumber API | Keterangan |
|--------|--------|------------|------------|
| Kartu Statistik | Total Pegawai, Aktif, Tidak Aktif, Training, Kontrak, Tetap, Pensiun | `GET /api/dashboard` | Data real-time |
| Payroll Summary | Total Payroll Diproses, Dibayar, Total Pendapatan/Potongan/THP | `GET /api/dashboard` | Executive hanya untuk Super Admin, Direktur, Accounting, Finance |
| Keuangan | THR, Bonus, Lembur, Pinjaman, BPJS, PPh21 | `GET /api/dashboard` | Executive only |
| Grafik | Payroll per bulan (chart batang) | `GET /api/dashboard` | 12 bulan |
| Grafik | Pertumbuhan pegawai per bulan | `GET /api/dashboard` | 12 bulan |
| Grafik | Turnover pegawai | `GET /api/dashboard` | 12 bulan |
| Tabel | Top/Bottom Performers (by gaji pokok) | `GET /api/dashboard` | 5 tertinggi & 5 terendah |
| Tabel | Payroll Terbaru (5 terakhir) | `GET /api/dashboard` | Status, nama, jumlah |
| Grid | Modul shortcuts (ikon ke menu lain) | Static | Link ke setiap menu |

### Cara Penggunaan

1. Setelah login, halaman dashboard muncul secara otomatis (redirect dari `/`)
2. **Scroll** untuk melihat semua bagian
3. **Klik modul shortcut** untuk navigasi cepat ke menu terkait
4. **Data otomatis reload** setiap kali halaman di-refresh
5. **Tidak ada input data** di dashboard — murni view-only

### Catatan Audit

- Dashboard hanya menampilkan data read-only
- Tidak ada aksi tulis yang bisa dilakukan
- Data keuangan (executive) disembunyikan untuk role non-executive

---

## 5.2 DATA PEGAWAI (`/pegawai`)

**Komponen:** `EmployeePage.tsx` (1519 baris)  
**Akses:** super_administrator, direktur_utama, direktur_operasional, direktur_bisnis, kepala_divisi, kepala_cabang, kepala_kantor_kas, supervisor, hrd, sdi, auditor_internal, spi, it_administrator

### Tampilan

Tabel daftar pegawai dengan fitur search, filter, pagination. Modal form untuk detail pegawai dengan 16 tab riwayat.

### Fitur Lengkap

| Fitur | Cara | Hak Akses |
|-------|------|-----------|
| Lihat daftar pegawai | Tabel utama, bisa di-scroll horizontal | Semua yang punya akses |
| Search pegawai | Kolom search di filter bar | Semua |
| Filter berdasarkan status | Dropdown filter | Semua |
| Lihat detail pegawai | Klik tombol "Detail" atau baris | Semua |
| Tambah pegawai | Klik "+ Tambah Pegawai" | `canCrud` (super_admin, hrd, sdi, it_admin) |
| Edit pegawai | Klik "Edit" di detail | `canCrud` |
| Hapus pegawai | Klik "Hps" di detail | `canDelete` (super_admin, hrd, sdi, accounting, finance, it_admin) |
| Upload foto | Klik "Upload Foto" di detail | `canCrud` |
| Lihat riwayat | 16 tab di detail pegawai | Semua |
| Tambah/edit riwayat | Di tab riwayat | `canCrud` |
| Export Excel | Tombol "Excel" | `canExport` |
| Cetak / Export PDF | Tombol "PDF" | `canExport` |

### 16 Tab Riwayat Pegawai

| No | Tab | Data |
|----|-----|------|
| 1 | Personal | Biodata (nama, NIK, tempat/tanggal lahir, alamat, kontak) |
| 2 | Pekerjaan | Jabatan, status pegawai, tanggal masuk |
| 3 | Grade Gaji | Grade, posisi, komponen gaji |
| 4 | Bank & BPJS | Rekening, BPJS, NPWP |
| 5 | Riwayat Jabatan | History perubahan jabatan |
| 6 | Riwayat Grade | History perubahan grade |
| 7 | Riwayat Gaji | History perubahan gaji |
| 8 | Riwayat Pendidikan | Pendidikan formal |
| 9 | Riwayat Pelatihan | Pelatihan/sertifikasi |
| 10 | Riwayat Sertifikasi | Sertifikasi profesional |
| 11 | Riwayat Organisasi | Keanggotaan organisasi |
| 12 | Riwayat Penghargaan | Penghargaan & prestasi |
| 13 | Riwayat Promosi & Mutasi | Promosi dan mutasi |
| 14 | Riwayat SP & Disiplin | Surat peringatan & tindakan disiplin |
| 15 | Riwayat Penilaian | Data penilaian kinerja |
| 16 | Riwayat Kontrak & MCU | Kontrak kerja & medical checkup |

### Cara Tambah Pegawai (HRD/SDI/Super Admin)

1. Klik **"+ Tambah Pegawai"** (hanya muncul jika user punya `canCrud`)
2. Isi form dengan field-field berikut (wajib ditandai):
   - **NIK** (unik, max 20 karakter)
   - **Nama Lengkap**
   - **Email** (digunakan untuk login)
   - **Tempat Lahir**, **Tanggal Lahir**
   - **Jenis Kelamin** (L/P)
   - **Agama**
   - **Status Perkawinan**
   - **Pendidikan Terakhir**
   - **Alamat**
   - **No. HP**
   - **Tanggal Masuk** (join_date)
   - **Status Pegawai** (tetap/kontrak/training)
   - **Jabatan** (dropdown dari data posisi)
   - **Grade** (dropdown dari grade scale)
   - **Atasan Langsung** (dropdown, opsional)
   - **Gaji Pokok**
   - **No. Rekening** (opsional)
   - **NPWP**
   - **BPJS Kesehatan**
   - **BPJS Ketenagakerjaan**
3. Klik **"Simpan"**
4. Sistem otomatis membuat akun user untuk pegawai (role: `pegawai`)

### Catatan Audit

- Setiap perubahan data pegawai tercatat di `audit_logs`
- Penghapusan pegawai otomatis me-nonaktifkan akun user terkait
- Cascading delete: data payroll dan pinjaman di-set `nullOnDelete` (history tetap aman)

---

## 5.3 SETTING GRADE GAJI (`/grade-gaji`)

**Komponen:** `GradeGajiPage.tsx` (4471 baris — halaman terbesar)  
**Akses:** super_administrator, direktur_utama, hrd, sdi  
**Sub-menu:** 13 tab

### Fungsi per Sub-menu

| No | Sub-menu | Deskripsi | API Controller |
|----|----------|-----------|----------------|
| 1 | Grade Pegawai | Lihat daftar grade scale (A1-D4) + range gaji | GradeReferenceController |
| 2 | Struktur Gaji | Kelola salary tier per posisi + grade | SalaryTierController |
| 3 | Komponen Penghasilan | Daftar komponen penghasilan (income_components) | IncomeComponentController |
| 4 | Komponen Potongan | Daftar komponen potongan (deduction_components) | DeductionComponentController |
| 5 | Formula Perhitungan | Formula payroll | PayrollFormulaController |
| 6 | Kenaikan Gaji | Setting kenaikan gaji per grade | SalaryIncreaseSettingController |
| 7 | Histori Gaji | Riwayat perubahan gaji | SalaryTierController (history) |
| 8 | Simulasi Payroll | Simulasi perhitungan gaji | PayrollFormulaController (simulate) |
| 9 | Mapping Grade-Jabatan | Map posisi ↔ grade | MappingGradeJabatanController |
| 10 | Benefit Pegawai | Benefit per grade | BenefitPegawaiController |
| 11 | Approval Gaji | Approval workflow untuk perubahan grade | GradeReferenceController (approval) |
| 12 | Salary Planning | Dashboard perencanaan gaji tahunan | SalaryPlanningController |
| 13 | Dashboard | Dashboard grade & distribusi pegawai | GradeDashboardController |

### Cara Setting Grade Scale (HRD/SDI/Super Admin)

1. Buka menu **"Setting Grade Gaji"**
2. Pilih tab **"Grade Pegawai"**
3. **Lihat daftar** grade scale yang sudah ada
4. **Tambah baru:** Klik "Tambah" → Isi Grade Code (A1, A2, ..., D4), Nama Grade, Kategori, Min/Max Gaji, Min/Max Masa Kerja → Simpan
5. **Edit:** Klik "Edit" pada baris → Ubah data → Simpan
6. **Hapus:** Klik "Hps" → Konfirmasi

### Cara Setting Salary Tier (HRD/SDI/Super Admin)

1. Pilih tab **"Struktur Gaji"**
2. Pilih **Posisi** dari dropdown
3. Pilih **Grade** yang akan dikonfigurasi
4. Isi komponen gaji per field (gaji_pokok, 11 tunjangan, 4 potongan)
5. Klik **"Simpan"**
6. Untuk menyalin ke grade lain: gunakan fitur **"Copy Scale"**

### Catatan Audit

- Perubahan grade scale membutuhkan approval (tab 11)
- Komponen penghasilan dan potongan bisa di-toggle aktif/non-aktif
- Semua perubahan tercatat di audit_logs

---

## 5.4 SEMUA GAJI / SALARY GROUP (`/gaji`)

**Komponen:** `SalaryPage.tsx` (~906 baris)  
**Akses:** super_administrator, direktur_utama, direktur_operasional, direktur_bisnis, kepala_divisi, kepala_cabang, supervisor, accounting, finance, auditor_internal, spi

### Tampilan

Tabel data gaji per pegawai per periode, lengkap dengan **kolom modul** dan **badge kelengkapan**. Data diurutkan berdasarkan kelengkapan (KURANG paling atas).

### Kolom Tabel

Bagian 1 — Komponen Gaji:

| No | Kolom | Tipe Data | Sumber |
|----|-------|-----------|--------|
| 1 | NO | Number | Urutan |
| 2 | NAMA | Text | employees.user.name |
| 3 | Gaji Pokok/Honor | Number | salary_groups.gaji_pokok |
| 4-14 | 11 Tunjangan (Fungsional, Komunikasi, Struktural, Jobdesc, Kendaraan, Pendidikan, Masa Kerja, Insentif, Makan, PPH, Jamsostek) | Number | salary_groups.tunj_* |
| 15 | JUMLAH | Number | komputasi total_bruto (gaji pokok + 11 tunjangan) |

Bagian 2 — Pendapatan Modul:

| No | Kolom | Tipe Data | Sumber |
|----|-------|-----------|--------|
| 16 | Absensi + Insentif | Number | payroll detail `tunj_makan_absensi + transport_absensi` |
| 17 | Lembur | Number | `lembur + bonus_makan_lembur` |
| 18 | Insentif Lain | Number | `insentif_produktivitas + insentif_deposito + insentif_tambahan` |
| 19 | JML PENDAPATAN | Number | total_bruto + (16..18) |

Bagian 3 — Potongan & Hasil:

| No | Kolom | Tipe Data | Sumber |
|----|-------|-----------|--------|
| 20 | Angsuran | Number | loan.angsuran (pot_angsuran) |
| 21 | PPh | Number | pph21_calculations.pph_perbulan (pot_pph) |
| 22 | BPJS | Number | jht_pegawai + jp_pegawai (pot_bpjs) |
| 23 | JML POTONGAN | Number | (20..22) |
| 24 | JML DITERIMA | Number | JML PENDAPATAN - JML POTONGAN |
| 25 | STATUS | Badge | **SIAP** (hijau) / **DISETUJUI** (oranye) / **KURANG** (merah) |
| 26 | Aksi | Button | Edit / Slip / Delete |

> **Catatan:** Nilai modul diambil dari data per periode (batch `whereIn`/`keyBy`); nilai potongan memakai nilai default salary group bila data modul belum ada, dan **dihitung ulang** di frontend setiap kali data berubah agar hasil selalu mengikuti modul terkini. Export Excel/PDF & tampilan mobile memakai perhitungan ulang yang sama.

### Badge Kelengkapan (STATUS)

| Badge | Arti |
|-------|------|
| 🟢 **SIAP** | Semua modul wajib + opsional-relevan **terisi dan sudah disetujui** (lengkap). |
| 🟠 **DISETUJUI** | Modul terisi semua, tapi masih ada yang **belum disetujui**. |
| 🔴 **KURANG** | Ada modul yang **belum terisi** — tooltip menampilkan daftarnya (mis. "Kurang: PPh 21, BPJS, Detail Lembur"). |

**Modul wajib:** PPh 21, BPJS, Absensi+Insentif, Detail Lembur.  
**Modul opsional (wajib bila relevan):** THR (bila ada data THR periode tsb), Insentif Deposito (bila ada), Pinjaman (bila ada angsuran aktif).

### Cara Penggunaan per Role

#### View (Super Admin, Direktur, Accounting, Finance, Auditor/SPI)

1. Buka menu **"Semua Gaji"**
2. Pilih **Bulan** dan **Tahun** dari dropdown filter
3. Tabel menampilkan data gaji untuk periode tersebut
4. **Sort** kolom dengan klik header tabel
5. **Export** ke Excel/PDF dengan tombol yang tersedia

#### Input/Edit (Accounting, Finance, Super Admin)

1. Pilih periode yang akan diinput
2. **Tambah baru:** Klik **"+ Tambah Data"** → Pilih pegawai → Isi komponen gaji → Simpan
3. **Edit:** Klik tombol **"Edit"** pada baris → Ubah nilai langsung di modal → Simpan
4. **Override:** Setiap field bisa diubah manual (nilai override akan marked dengan badge "manual")
5. **Auto-fill:** Jika grade telah disetting, klik **"Auto-fill from Grade"** untuk mengisi otomatis

#### Generate Periode Baru (Accounting, Super Admin)

1. Klik **"Generate Next Period"**
2. Sistem menyalin data salary group dari periode sebelumnya
3. Data baru muncul dengan status **"draft"**

#### Approval (Hanya yang punya canVerify/canApprove)

Lihat [Alur Approval 3 Tahap](#6-alur-approval-3-tahap)

### Catatan Audit

- Setiap perubahan salary group tercatat di audit_logs
- Status berubah: `draft` → `verified` → `approved` → `paid`
- Nilai override manual ditandai dengan source badge

---

## 5.5 PPH 21 (`/pph21`)

**Komponen:** `PPH21Page.tsx` (777 baris)  
**Akses:** super_administrator, direktur_utama, accounting, finance, auditor_internal, spi

### Tampilan

Tabel dengan detail perhitungan PPh21 per pegawai per periode.

### Metode Perhitungan

| Metode | Deskripsi | Cocok Untuk |
|--------|-----------|-------------|
| **Progressive** | Tarif pasal 17 UU PPh (5%-35%) berlapis | Pegawai dengan penghasilan tinggi |
| **TER** | Tarif Efektif Rata-rata (PP 58/2023) | Pegawai tetap pada umumnya |
| **Fixed** | Nominal tetap per bulan | Kasus khusus |

### 5 Lapisan Pajak Progresif

| Lapisan | PKP Range | Tarif |
|---------|-----------|-------|
| Lapisan 1 | Rp0 - Rp60.000.000 | 5% |
| Lapisan 2 | Rp60.000.001 - Rp250.000.000 | 15% |
| Lapisan 3 | Rp250.000.001 - Rp500.000.000 | 25% |
| Lapisan 4 | Rp500.000.001 - Rp5.000.000.000 | 30% |
| Lapisan 5 | > Rp5.000.000.000 | 35% |

### Cara Penggunaan (Accounting, Super Admin)

1. Buka menu **"PPh 21"**
2. Pilih **Bulan** dan **Tahun**
3. **Auto-fill:** Klik "Auto-fill" untuk mengambil data dari salary_groups, BPJS, THR
4. **Tambah manual:** Klik "+ Tambah" → Pilih pegawai → Pilih metode → Isi data → Simpan
5. **Edit:** Klik "Edit" pada baris → Ubah nilai → Simpan
6. **Generate periode baru:** Klik "Generate Next Period"
7. **Lihat detail:** Klik baris untuk melihat breakdown 5 lapisan pajak

> **Gate sistematis:** input/simpan PPh21 ditolak 422 bila pegawai belum terdaftar di menu **Semua Gaji** periode tsb (lihat §9.3).

### Approval

- **Verify:** Klik "Verify" (Super Admin, Direktur Utama)
- **Approve:** Klik "Approve" (Super Admin, Direktur Utama) — membutuhkan PIN

### Catatan Audit

- Perhitungan PPh21 menggunakan service `PajakTERService` dan `PayrollService`
- Data PPh21 harus sudah **approved** sebelum Payroll bisa di-**pay**
- Setiap perubahan PPh21 tercatat di audit_logs

---

## 5.6 THR (`/thr`)

**Komponen:** `ThrPage.tsx` (~554 baris) + `ThrSlipView.tsx` (351 baris)  
**Akses:** super_administrator, direktur_utama, accounting, finance, auditor_internal, spi

### Tampilan

Tabel daftar THR/Bonus per pegawai + tombol **Slip** per baris.

### Kolom Tabel

| Kolom | Sumber Data |
|-------|-------------|
| NIK | employees.nik |
| Nama | employees.user.name |
| Periode | thr.periode |
| Jenis | thr.jenis (THR / Bonus / Reward) |
| Jumlah | thr.jumlah |
| Tanggal Bayar | thr.tanggal_bayar |
| Status | pending / dibayar / dibatalkan |
| Keterangan | thr.keterangan |
| Aksi | Edit / Delete / **Slip** |

### Cara Input THR (Accounting, Super Admin)

1. Buka menu **"THR"**
2. Klik **"+ Tambah THR/Bonus"**
3. Pilih **Pegawai** dari dropdown → *harus sudah terdaftar di Semua Gaji periode tsb* (jika tidak: pesan 422 "Pegawai belum terdaftar di menu Semua Gaji periode ...")
4. Pilih **Jenis** (THR / Bonus / Reward)
5. Input **Jumlah**
6. Pilih **Tanggal Bayar**
7. Pilih **Status** (pending / dibayar / dibatalkan)
8. Tambahkan **Keterangan** (opsional)
9. Klik **"Simpan"**

### Slip THR (tampilan + unduh + cetak)

- Klik tombol **"Slip"** pada baris THR → membuka `ThrSlipView`.
- Slip menampilkan identitas pegawai, periode, jenis THR, jumlah, formula/status, dan QR.
- Tombol **"Unduh PDF"** (jsPDF: QR, watermark, tabel) dan **"Cetak"** (`window.print()`).
- Kembali ke daftar dengan tombol **"Kembali"**.
- Endpoint: `GET /api/thr/{thr}/slip`.
- Cara lain: menu **Slip Gaji → tombol "Slip THR"** (dashboard & detail slip gaji via `thrMap`).

> **Catatan audit:** Data THR masuk ke perhitungan payroll saat generate (sebagai *Insentif Tambahan* + diproses PPh21). Slip gaji reguler **tetap** memuat komponen THR; slip THR adalah dokumen tersendiri untuk arsip/penyaluran. Status dibayar/dibatalkan bisa diubah kapan saja.

---

## 5.7 BPJS (`/bpjs`)

**Komponen:** `BpjsPage.tsx` + 8 component tabs  
**Akses:** super_administrator, direktur_utama, direktur_operasional, accounting, finance, auditor_internal, spi

### 8 Tab BPJS

| Tab | Komponen | Fungsi |
|-----|----------|--------|
| Data BPJS Pegawai | `DataBpjsTab` | Daftar data BPJS per pegawai |
| Perhitungan BPJS | `PerhitunganBpjsTab` | Preview perhitungan BPJS otomatis (logika identik dengan backend) |
| Detail BPJS | `DetailBpjsTab` | Rincian perhitungan (popup modal) |
| Export BPJS | `ExportBpjsTab` | Export data BPJS ke Excel/PDF |
| Import BPJS | `ImportBpjsTab` | Import data BPJS dari file |
| Approval BPJS | `ApprovalBpjsTab` | Verify & approve BPJS |
| Riwayat BPJS | `RiwayatBpjsTab` | Histori perubahan BPJS |
| **Setting BPJS** | `BpjsSettingsSection` | Kelola tarif, dasar hitung, pembulatan, komponen gaji, approval setting (lihat §5.13) |

### Perhitungan BPJS Otomatis

Rumus inti: `iuran = dasar_efektif × (rate / 100)` (+ Tambahan Tetap utk JHT Pegawai), dengan cap `max_wage` dan pembulatan sesuai setting.

Tarif default (dari `BpjsSettingSeeder`, dapat berubah via Setting BPJS):

| Komponen | Perusahaan | Pegawai | Dasar Default |
|----------|-----------|---------|---------------|
| JHT | 3.7%* | 2% | Gaji + Tunj. Struktural |
| JKK+JKM | 0.24%+0.30%* | 0% | Gaji + Tunj. Struktural |
| JP | 2% | 1% | Gaji Pokok (cap Rp10.547.400) |
| JPK | 5% | 0% | Gaji Pokok (cap Rp12.000.000) |

> *Tarif aktual mengikuti baris setting di database; contoh angka di layar Perhitungan diambil real-time dari `GET /bpjs-settings`.

### Dasar Perhitungan (semua opsi kini fungsional — sinkron `BpjsController@resolveDasar`)

| Nilai Setting | Dasar Efektif yang Dipakai Backend |
|---------------|-----------------------------------|
| `gaji_pokok` (alias lama: `gaji`) | Gaji pokok pegawai pada periode tsb (dari Semua Gaji; fallback grade) |
| `gaji_bpjs` | Gaji pokok + Tunjangan Struktural |
| `penghasilan_tetap` | Gaji pokok + seluruh 12 tunjangan (kolom SalaryGroup) |
| `penghasilan_bruto` | Sama dengan penghasilan_tetap pada level komponen gaji |
| `custom_formula` | **Jumlah komponen yang dicentang di tab Komponen Gaji** (fallback Gaji + Tunj. Struktural bila tidak ada yang dicentang) |
| kosong / nilai tak dikenal | Perilaku lama: JHT/JKK/JKM → Gaji+Struktural; JP/JPK → Gaji Pokok |

**Sumber nilai komponen:** kolom SalaryGroup pegawai per periode (`gaji_pokok` + 11 tunjangan) — mengikuti struktur grade; bila pegawai belum punya SalaryGroup, hanya gaji pokok grade yang terpakai.

### Pembulatan (kini aktif di backend)

| Metode | Hasil contoh 1.234.567,89 |
|--------|--------------------------|
| none (default) | 1.234.567,89 |
| up | 1.234.568 |
| down | 1.234.567 |
| thousands | 1.235.000 |
| hundreds | 1.234.600 |

Pembulatan diterapkan pada setiap nominal iuran akhir (termasuk Tambahan Tetap JHT Pegawai).

### Cara Penggunaan (Accounting, Super Admin)

1. Buka menu **"BPJS"**
2. Pilih **Bulan** dan **Tahun**
3. **Generate:** Klik "Generate" untuk membuat data BPJS periode baru
4. **Auto-fill upah_sebulan** dari grade pegawai
5. **Calculate All:** Hitung semua BPJS untuk periode
6. **Verifikasi** data perhitungan di tab Detail

### Catatan Audit

- BPJS Settings memiliki approval workflow sendiri (terpisah dari approval utama)
- Tarif & parameter BPJS diubah melalui tab **Setting BPJS** di halaman ini (menu Setting Penggajian lama sudah terintegrasi ke sini)
- Tab Perhitungan menampilkan preview dengan rumus yang sama persis dengan backend (`resolveDasar` + `applyRounding`)

---

## 5.8 PRODUKTIVITAS — ABSENSI + INSENTIF (`/produktivitas`)

**Komponen:** `ProductivityPage.tsx` (1000 baris)  
**Akses:** super_administrator, direktur_utama, direktur_operasional, direktur_bisnis, kepala_divisi

### Dua Modul dalam Satu Halaman

#### Modul 1: Absensi Bulanan

**Kolom Tabel:**
| Kolom | Keterangan |
|-------|------------|
| NIK | Dari relasi employee |
| Nama | Dari relasi employee |
| Jumlah Hadir | Input manual |
| Sakit | Input manual |
| Cuti | Input manual |
| Dinas Luar | Input manual |
| Terlambat | Input manual |
| Tidak Absen Sore | Input manual |
| Tunjangan per Hari | Auto-fill dari grade |
| Total Diterima | Komputasi (hadir × tunj_per_hari) |

**Cara Input (Super Admin, Admin):**
1. Pilih periode
2. Klik **"+ Tambah"** atau edit langsung di tabel (inline edit)
3. Input jumlah hadir, sakit, cuti, dinas, terlambat
4. **Auto-fill tunj_per_hari** dari grade pegawai
5. Simpan

#### Modul 2: Insentif Produktivitas

**Kolom Tabel:**
| Kolom | Keterangan |
|-------|------------|
| NIK Marketing | Relasi employee |
| Nama Nasabah | Input manual |
| Plafond | Input manual |
| Fund Admin | Input manual |
| Pend Adm | Input manual |
| Rate (%) | Input manual |
| Nilai Insentif | Auto-komputasi |

### Fitur Khusus

| Fitur | Cara | Keterangan |
|-------|------|------------|
| Import Fingerprint | Klik "Import" | Parse file XLSX/PDF absensi fingerprint |
| PDF per Kelompok | Klik "Export PDF" | Ekspor per kelompok/kategori |
| Verify | Klik "Verify" | Approval tahap 1 |
| Approve | Klik "Approve" | Approval tahap 2 |

### Catatan Audit

- Setiap perubahan absensi dan insentif produktivitas tercatat
- Import fingerprint mem-parsing data dari mesin fingerprint

---

## 5.9 DETAIL LEMBUR (`/lembur`)

**Komponen:** `OvertimePage.tsx` (563 baris)  
**Akses:** super_administrator, direktur_utama, direktur_operasional, kepala_divisi, supervisor

### Tampilan

Tabel dengan inline editing untuk input jam lembur.

### Perhitungan Lembur Otomatis

| Komponen | Rumus |
|----------|-------|
| Upah Per Jam (UPJ) | gaji_pokok / 173 |
| Lembur UU Jam 1 | UPJ × 1.5 |
| Lembur UU Jam Lanjut | UPJ × 2.0 × (jam - 1) |
| Lembur Perusahaan Jam 1-8 | UPJ × 2.0 × min(jam, 8) |
| Lembur Perusahaan Jam 9 | UPJ × 3.0 |
| Lembur Perusahaan Jam 10-12 | UPJ × 4.0 × (jam - 9) |
| Bonus Makan | tunj_makan (jika jam ≥ 3) |

### Cara Input (Super Admin, Supervisor, KaDiv)

1. Buka menu **"Detail Lembur"**
2. Pilih **Bulan** dan **Tahun**
3. Pilih **Pegawai** (atau tampilkan semua)
4. Input **total jam lembur** di kolom inline
5. **Auto-calculate:** Sistem langsung menghitung:
   - Total lembur UU
   - Total lembur Perusahaan
   - Bonus Makan
6. **Simpan** setiap baris

### Catatan Audit

- Perhitungan lembur menggunakan data gaji_pokok dari salary_groups
- Bonus makan diambil dari grade pegawai

---

## 5.10 INSENTIF DEPOSITO (`/insentif`)

**Komponen:** `IncentivePage.tsx` (498 baris)  
**Akses:** super_administrator, direktur_utama, direktur_bisnis, finance

### Tampilan

Tabel insentif deposito per marketing dengan subtotal per marketing.

### Kolom Tabel

| Kolom | Sumber |
|-------|--------|
| Marketing | Relasi employee |
| Nama Nasabah | Input manual |
| Nominal Deposito | Input manual |
| Rate (%) | Input manual |
| Insentif Diterima | nominal × rate / 100 / 12 |
| Tenor (bulan) | Input manual |
| Supervisor | Input manual |
| Kelompok | Yeyen / Ali / Prima / Gita / Levi A / dll |

### Cara Input (Finance, Super Admin)

1. Buka menu **"Insentif Deposito"**
2. Klik **"+ Tambah Insentif"**
3. Pilih **Marketing** (dropdown employee)
4. Input **Nama Nasabah**
5. Input **Nominal Deposito**
6. Input **Rate (%)** — insentif_diterima auto-hitung
7. Input **Tenor**
8. Pilih **Supervisor**
9. Pilih **Kelompok**
10. Klik **"Simpan"**

### Fitur Khusus

| Fitur | Cara |
|-------|------|
| Export PDF per Kelompok | Filter kelompok → Klik "PDF" |
| Subtotal per Marketing | Otomatis di tabel |
| Verify | Klik "Verify" |
| Approve | Klik "Approve" |

### Catatan Audit

- Nilai insentif deposito dipakai saat generate payroll
- Setiap perubahan tercatat di audit_logs

---

## 5.11 SLIP GAJI (`/slip-gaji`)

**Komponen:** `PaySlipPage.tsx` (671 baris)  
**Akses:** SEMUA ROLE (pegawai hanya lihat data sendiri)

### Tampilan

Dashboard ringkasan + detail slip per pegawai.

### Status Akses per Role

| Role | Dapat Melihat |
|------|---------------|
| Pegawai | Slip gaji sendiri (filter by scope) |
| Supervisor/KaDiv/KaCab | Semua slip di unitnya |
| HRD/SDI | Semua slip |
| Accounting/Finance | Semua slip |
| Direktur | Semua slip |
| Super Admin | Semua slip |

### Detail Slip Gaji

**PENDAPATAN:**
| Komponen | Sumber Data |
|----------|-------------|
| Gaji Pokok | detail_pendapatan->gaji_pokok |
| Tunj. Fungsional | detail_pendapatan->tunj_fungsional |
| Tunj. Komunikasi | detail_pendapatan->tunj_komunikasi |
| Tunj. Struktural | detail_pendapatan->tunj_struktural |
| Tunj. Jobdesc | detail_pendapatan->tunj_jobdesc |
| Tunj. Kendaraan | detail_pendapatan->tunj_kendaraan |
| Tunj. Pendidikan | detail_pendapatan->tunj_pendidikan |
| Tunj. Masa Kerja | detail_pendapatan->tunj_masakerja |
| Tunj. Insentif | detail_pendapatan->tunj_insentif |
| Tunj. Makan | detail_pendapatan->tunj_makan |
| Tunj. PPH | detail_pendapatan->tunj_pph |
| Tunj. Jamsostek | detail_pendapatan->tunj_jamsostek |
| Total Bruto | detail_pendapatan->total_bruto |
| Tunj. Makan Absensi | detail_pendapatan->tunj_makan_absensi |
| Transport Absensi | detail_pendapatan->transport_absensi |
| Insentif Produktivitas | detail_pendapatan->insentif_produktivitas |
| Insentif Deposito | detail_pendapatan->insentif_deposito |
| Insentif Tambahan | detail_pendapatan->insentif_tambahan |
| Lembur | detail_pendapatan->lembur |
| Bonus Makan Lembur | detail_pendapatan->bonus_makan_lembur |

**POTONGAN:**
| Komponen | Sumber Data |
|----------|-------------|
| PPh 21 | detail_potongan->pph |
| BPJS | detail_potongan->bpjs |
| Angsuran Pinjaman | detail_potongan->angsuran |

### Cara Penggunaan

1. Buka menu **"Slip Gaji"**
2. **Dashboard view:** Tampilkan ringkasan semua payroll
3. **Select employee:** Pilih pegawai untuk lihat detail
4. **Lihat slip:** Detail pendapatan, potongan, dan gaji bersih
5. **Download PDF:** Klik "PDF" → Generate slip dengan QR code
6. **Print:** Klik "Cetak"
7. **Slip THR:** Bila pegawai punya data THR periode tsb, tersedia tombol **"Slip THR"** (dashboard & header detail) → membuka `ThrSlipView` untuk unduh PDF/cetak slip THR terpisah

### QR Code

- Setiap slip PDF memiliki QR code berisi UUID payroll
- UUID digunakan untuk verifikasi keaslian slip
- Format QR: URL ke endpoint verifikasi

### Catatan Audit

- Slip hanya bisa diunduh jika status payroll sudah **paid**
- Generate PDF dilakukan di backend (DomPDF)
- QR code memudahkan verifikasi slip

---

## 5.12 PINJAMAN (`/pinjaman`)

**Komponen:** `LoanPage.tsx` (335 baris)  
**Akses:** super_administrator, direktur_utama, direktur_operasional, kepala_cabang, accounting, finance

### Tampilan

Tabel pinjaman dengan status dan sisa limit.

### Kolom Tabel

| Kolom | Sumber Data |
|-------|-------------|
| NIK | employees.nik |
| Nama | employees.user.name |
| Jenis Pinjaman | loans.jenis_pinjaman (qardhul_hasan / reguler) |
| Total Pinjaman | loans.total_pinjaman |
| Angsuran/Bulan | loans.angsuran_perbulan |
| Tenor | loans.tenor |
| Sisa Angsuran | loans.sisa_angsuran |
| Total Terbayar | loans.total_terbayar |
| Status | Badge: active / lunas / default |
| Sisa Limit | Auto dari grade pegawai |

### Cara Input Pinjaman (Accounting, Finance, Super Admin)

1. Buka menu **"Pinjaman"**
2. Klik **"+ Tambah Pinjaman"**
3. Pilih **Pegawai**
4. Pilih **Jenis Pinjaman** (Qardhul Hasan / Reguler)
5. Input **Total Pinjaman** (validasi sisa limit dari grade)
6. Input **Tenor** (bulan)
7. **Angsuran per bulan** auto-hitung (total_pinjaman / tenor)
8. Klik **"Simpan"**

### Approval Pinjaman

- **Verify:** Super Admin, Direktur, Kepala Cabang
- **Approve:** Super Admin, Direktur Utama, Direktur Operasional

### Catatan Audit

- Pinjaman qardhul_hasan memiliki limit berdasarkan grade pegawai
- Angsuran pinjaman otomatis masuk ke potongan payroll
- Status pinjaman: active → lunas (jika semua angsuran terbayar) / default (jika macet)

---

## 5.13 SETTING MODUL (TERINTEGRASI PER HALAMAN)

Menu `/setting-penggajian` lama sudah **dihapus dari sidebar**. Seluruh setting modul kini berupa tab/section di halaman modul masing-masing:

| Setting | Lokasi | Komponen |
|---------|--------|----------|
| Setting BPJS | Menu BPJS → tab "Setting BPJS" | `BpjsSettingsSection` |
| Setting PPh 21 | Menu PPh 21 → tombol "Setting PPh 21" (view *setting*) | `PPH21SettingComponent` |
| Setting Detail Lembur | Menu Detail Lembur → tombol "⚙ Setting Detail Lembur" | `OvertimeSettingsSection` |
| Setting Absensi & Insentif | Menu Absensi+Insentif → tab setting | `AbsensiInsentifSettingsSection` |
| Setting Insentif Deposito | Menu Insentif Deposito → tab setting | `InsentifDepositoSettingsSection` |

### Setting BPJS — Sub-Tab (`BpjsSettingsSection`)

| Sub-Tab | Fungsi |
|---------|--------|
| Tarif BPJS | Rate Perusahaan/Pegawai, Dasar Perhitungan, Tambahan Tetap per komponen (JHT/JKK/JKM/JP/JPK) |
| Rumus Perhitungan | Menampilkan **rumus efektif dinamis** (dasar hitung, tambahan tetap, cap, pembulatan) — read-only |
| Batas Maksimum Upah | Cap upah (`max_wage`) per komponen — dipakai sebelum perkalian rate |
| Pembulatan | Metode pembulatan per komponen: none / up / down / thousands / hundreds (**aktif di backend**) |
| Komponen Gaji | Centang komponen gaji sebagai dasar hitung; **aktif saat Dasar Perhitungan = "Custom"**; nilai diambil dari Semua Gaji pegawai per periode (mengikuti struktur grade) |
| Pending Approval | Antrian perubahan menunggu persetujuan direksi |
| Status Kepesertaan / Mapping Akun | Informasi & mapping akun jurnal |
| Audit Log | Riwayat perubahan + riwayat approval |

### Alur Approval Setting BPJS

1. **Input** (semua role dengan akses menu): ubah tarif/dasar/pembulatan/komponen → klik "Simpan Semua Tarif" → wajib isi **Alasan perubahan**.
2. **Role direksi** (super_administrator, direktur_utama, direktur_operasional, direktur_bisnis): perubahan **langsung aktif** (`applyChanges`) + tercatat di audit log.
3. **Role lain** (accounting, finance, dst.): perubahan masuk antrian — status setting menjadi **Pending**, muncul di sub-tab **Pending Approval** (badge jumlah antrian).
4. **Persetujuan**: direksi membuka sub-tab Pending Approval → tombol **"✓ Setujui"** / **"✕ Tolak"** tersedia per item:
   - Setujui → `POST /bpjs-settings/{id}/approval {action:"approve"}` → perubahan diterapkan.
   - Tolak → wajib isi alasan penolakan → status ditolak, setting kembali normal.
5. Seluruh proses tercatat di `bpjs_audit_logs` + `bpjs_setting_approvals` (requester, approver, old/new value).

> **Perbaikan v1.4:** tombol Setujui/Tolak sebelumnya tidak pernah tampil karena role dibaca dari `window.__USER_ROLE__` yang tidak pernah di-set; kini dibaca dari `usePermission().role`. Backend tetap memvalidasi role direksi (`BpjsSettingController@processApproval`).

### Parameter Default Setting BPJS

| Parameter | Default Seeder | Keterangan |
|-----------|---------------|------------|
| JHT Perusahaan / Pegawai | 3.7% / 2% | dasar Gaji+Struktural |
| JKK + JKM Perusahaan | 0.24% / 0.30% | dasar Gaji+Struktural |
| JP Perusahaan / Pegawai | 2% / 1% | dasar Gaji Pokok, cap Rp10.547.400 |
| JPK Perusahaan | 5% | dasar Gaji Pokok, cap Rp12.000.000 |

**Catatan:** Perubahan setting BPJS oleh non-direksi memerlukan approval (alur di atas); perhitungan BPJS baru memakai setting setelah disetujui/aktif.

---

## 5.14 AUDIT LOG (`/audit-log`)

**Komponen:** `AuditLogPage.tsx` (265 baris)  
**Akses:** super_administrator, auditor_internal, spi, it_administrator

### Tampilan

Tabel audit log dengan sistem blockchain-style chain of trust.

### Aksi yang Tercatat

| Aksi | Kode | Contoh |
|------|------|--------|
| Generate Payroll | PAYROLL_GENERATE | Generate slip gaji |
| Generate Bulk | PAYROLL_GENERATE_BULK | Generate all payrolls |
| Update Payroll | PAYROLL_UPDATE | Edit catatan payroll |
| Delete Payroll | PAYROLL_DELETE | Hapus payroll |
| Bulk Pay | PAYROLL_BULK_PAY | Publish all payrolls |
| Verify | VERIFY | Verifikasi data |
| Approve | APPROVE | Menyetujui data |
| Pay | PAY | Pembayaran payroll |
| Setup PIN | PIN_SETUP | Setup PIN approval |
| Change PIN | PIN_CHANGE | Ganti PIN |
| Verify Failed | PIN_VERIFY_FAILED | Percobaan verify gagal |
| Approve Failed | PIN_APPROVE_FAILED | Percobaan approve gagal |
| Pay Failed | PIN_PAY_FAILED | Percobaan pay gagal |

### Kolom Audit Log

| Kolom | Deskripsi |
|-------|-----------|
| ID | Primary key |
| User | User yang melakukan aksi |
| Action | Kode aksi |
| Model | Tipe data (Payroll, SalaryGroup, dll) |
| Model ID | ID record |
| Description | Deskripsi human-readable |
| Old Values | JSON data sebelum perubahan |
| New Values | JSON data setelah perubahan |
| IP Address | Alamat IP user |
| User Agent | Browser/device |
| Hash | bcrypt hash dari seluruh payload |
| Previous Hash | Hash dari log sebelumnya |
| Created At | Waktu kejadian |

### Cara Penggunaan

1. Buka menu **"Audit Log"**
2. **Filter** berdasarkan aksi (dropdown)
3. **Search** berdasarkan user atau deskripsi
4. **Lihat detail:** Klik baris untuk melihat popup detail
5. **Verify Chain:** Klik "Verify Chain Integrity" untuk memvalidasi hash rantai

### Verifikasi Chain Integrity

- Sistem memeriksa rantai hash dari log pertama hingga terakhir
- Jika ada hash yang tidak cocok, rantai dianggap **broken**
- Fitur ini mendeteksi modifikasi data audit secara ilegal

### Catatan Audit

- Semi real-time: setiap perubahan data langsung tercatat
- Hash chain menggunakan bcrypt (previous_hash + data baru → hash baru)
- Tidak ada cara untuk mengubah audit log tanpa memutus rantai hash

---

## 5.15 SETTING SYSTEM (`/lainnya`)

**Komponen:** `MorePage.tsx` (~1130 baris)  
**Akses:** super_administrator, it_administrator

### Fitur Lengkap

| Fitur | Deskripsi | API |
|-------|-----------|-----|
| User Management | CRUD user, assign role | UserManagementController |
| System Settings | Update company info, geo-fencing, sessions | SettingsController |
| Landing Page | Edit konten landing page (hero, stats, products, services, steps, about, download, CTA, blogs) | LandingContentController |
| Upload Logo | Upload logo, favicon, logo_light | SettingsController |
| **Hak Akses Role** | Atur akses menu per role (12 role × 3 grup menu) | PermissionsController (`/permissions/*`) |

### Hak Akses Role

1. Buka tab **"Hak Akses Role"**
2. Pilih **Role** dari dropdown (12 role terkurasi: super_administrator, direktur_utama, direktur_operasional, direktur_bisnis, hrd, sdi, accounting, finance, auditor_internal, spi, it_administrator, pegawai)
3. Menu dikelompokkan dalam **3 grup**: *Modul Penggajian*, *Data & Master*, *Sistem*
4. Centang / kosongkan menu per grup; gunakan tombol **"Pilih Semua" / "Hapus Semua"** per grup
5. Klik **"Simpan"** → `POST /permissions/update`
6. Simpan ulang hanya untuk role yang diubah

> Daftar menu dibangkitkan dari struktur (`MENU_GROUPS`) sehingga selalu sinkron dengan sidebar. Perubahan berlaku setelah halaman dimuat ulang.

### User Management

1. Buka tab **"User Management"**
2. **Lihat daftar user:** Tabel semua user + role
3. **Tambah user:** Klik "Tambah User" → Isi email, password, nama, role → Simpan
4. **Edit user:** Klik "Edit" → Ubah data/role → Simpan
5. **Hapus user:** Klik "Hps" → Konfirmasi

**Validasi Role:**
- Role harus salah satu dari 17 role yang terdaftar
- Email harus unik

### System Settings

1. Buka tab **"System Settings"**
2. Edit parameter:
   - Nama Perusahaan
   - Alamat
   - Telepon
   - Email
   - Website
   - Maksimal Session per User (default: 3)
   - GeoFencing (enable/disable)
   - Latitude/Longitude Kantor
   - Radius GeoFence (default: 100 meter)
3. Klik **"Simpan"**

### Landing Page Editor

1. Buka tab **"Landing Page"**
2. Edit konten:
   - Hero Section (judul, deskripsi, gambar)
   - Stats (jumlah pegawai, cabang, tahun, penghargaan)
   - Products (daftar produk)
   - Services (layanan)
   - Steps (alur)
   - About (tentang perusahaan)
   - Download (link APK/Play Store)
   - CTA (call to action)
   - Blogs (artikel)
3. Klik **"Simpan"**

### Catatan Audit

- Perubahan setting dan landing page tercatat di audit_logs
- Upload logo dalam format base64

---

## 5.16 PIN SETUP (`/pin-setup`)

**Komponen:** `PinSetupPage.tsx` (148 baris)  
**Akses:** super_administrator, direktur_utama, direktur_operasional, direktur_bisnis, kepala_divisi, kepala_cabang

### Fungsi

Setup dan perubahan PIN 6 digit yang digunakan untuk proses approval (verify, approve, pay).

### Cara Setup PIN (Pertama Kali)

1. Buka menu **"PIN Setup"**
2. Sistem menampilkan status "Belum memiliki PIN"
3. Input **PIN Baru** (6 digit angka)
4. Konfirmasi **PIN** (input ulang)
5. Klik **"Buat PIN"**
6. API: `POST /api/pin/setup`
7. PIN tersimpan (bcrypt hash) di user record

### Cara Ganti PIN

1. Buka menu **"PIN Setup"**
2. Sistem menampilkan status "PIN sudah di-set"
3. Input **PIN Saat Ini**
4. Input **PIN Baru**
5. Konfirmasi **PIN Baru**
6. Klik **"Ganti PIN"**
7. API: `POST /api/pin/change`

### Validasi

- PIN harus 6 digit angka
- PIN baru harus sama dengan konfirmasi
- PIN saat ini harus benar (untuk ganti PIN)
- Jika salah PIN > 3 kali, user harus hubungi admin (reset)

### Catatan Audit

- Setup PIN dan change PIN tercatat di audit_logs
- Kegagalan verify/approve/pay karena PIN salah juga tercatat
- PIN tidak pernah dikembalikan dalam bentuk plain text

---

## 5.17 PROFIL (`/profil`)

**Komponen:** `ProfilePage.tsx` (95 baris)  
**Akses:** SEMUA ROLE

### Fitur

| Fitur | Deskripsi | API |
|-------|-----------|-----|
| Lihat Profil | Nama, email, role | `GET /api/me` |
| Edit Nama | Ubah nama lengkap | `PUT /api/profile` |
| Edit Email | Ubah email | `PUT /api/profile` |
| Ganti Password | Input current + new password | `PUT /api/profile` |

### Cara Penggunaan

1. Buka menu **"Profil"**
2. Ubah field yang diperlukan:
   - **Nama** — nama lengkap
   - **Email** — email login (harus unik)
   - **Password** — isi current password + password baru + konfirmasi
3. Klik **"Simpan"**

### Catatan Audit

- Informasi role ditampilkan read-only
- Email adalah unique identifier untuk login
- Perubahan password tidak mempengaruhi session aktif

---

# 6. ALUR APPROVAL 3 TAHAP

## 6.1 Diagram Alur

```
┌──────────────────────────────────────────────────────────────┐
│                    APPROVAL WORKFLOW                          │
│                                                              │
│  [DRAFT] ← Status awal setelah data diinput                  │
│     │                                                        │
│     │ POST /api/approval/verify                              │
│     │ Body: { model_type, model_id, pin, lat, lng }         │
│     ▼                                                        │
│  [VERIFIED]                                                  │
│     │ ◄─ Yang bisa verify:                                   │
│     │     super_administrator                                │
│     │     direktur_utama                                     │
│     │     direktur_operasional                               │
│     │     direktur_bisnis                                    │
│     │     kepala_divisi                                      │
│     │     kepala_cabang                                      │
│     │     supervisor                                         │
│     │                                                        │
│     │ POST /api/approval/approve                             │
│     │ Body: { model_type, model_id, pin, lat, lng }         │
│     ▼                                                        │
│  [APPROVED]                                                  │
│     │ ◄─ Yang bisa approve:                                  │
│     │     super_administrator                                │
│     │     direktur_utama                                     │
│     │     direktur_operasional                               │
│     │     direktur_bisnis                                    │
│     │                                                        │
│     │ POST /api/approval/pay                                 │
│     │ Body: { model_type, model_id, pin, lat, lng }         │
│     ▼                                                        │
│  [PAID]                                                      │
│     │ ◄─ Yang bisa pay:                                      │
│     │     super_administrator                                │
│     │     direktur_utama                                     │
│     │     direktur_operasional                               │
│     │     direktur_bisnis                                    │
│     │                                                        │
│     └── FINAL STATUS ──→ Slip PDF bisa diunduh               │
└──────────────────────────────────────────────────────────────┘
```

## 6.2 Model yang Bisa di-Approval (10 Model)

| Model | approvable_type | Tabel |
|-------|----------------|-------|
| Payroll | App\Models\Payroll | payrolls |
| SalaryGroup | App\Models\SalaryGroup | salary_groups |
| PPH21Calculation | App\Models\PPH21Calculation | pph21_calculations |
| BpjsCalculation | App\Models\BpjsCalculation | bpjs_calculations |
| MonthlyAttendance | App\Models\MonthlyAttendance | monthly_attendances |
| Overtime | App\Models\Overtime | overtimes |
| Incentive | App\Models\Incentive | incentives |
| ProductivityIncentive | App\Models\ProductivityIncentive | productivity_incentives |
| InsentifTambahan | App\Models\InsentifTambahan | insentif_tambahan |
| Loan | App\Models\Loan | loans |

## 6.3 Cara Melakukan Approval

### Melalui Halaman (Frontend)

1. Buka halaman data yang akan di-approve (misal: `/gaji`, `/slip-gaji`)
2. Cari baris data dengan status **"draft"** (untuk verify) atau **"verified"** (untuk approve/pay)
3. Klik tombol **"Verify"**, **"Approve"**, atau **"Pay"** pada baris tersebut
4. **Modal PIN muncul** → Masukkan PIN 6 digit
5. **GeoFence check** → Sistem memeriksa lokasi GPS (harus dalam radius 100m dari kantor)
6. Jika valid → Status berubah
7. Jika tidak valid → Error message

### Via Backend (API Direct)

```
POST /api/approval/verify
Headers: Authorization: Bearer {token}
Body: {
    "model_type": "App\\Models\\Payroll",
    "model_id": 123,
    "pin": "123456",
    "lat": -5.4500,
    "lng": 105.2667
}
```

### Validasi

| Validasi | Deskripsi |
|----------|-----------|
| PIN | 6 digit, bcrypt hash, match dengan user |
| GeoFence | Jarak dari kantor < 100 meter |
| Status Flow | Harus berurutan (draft → verified → approved → paid) |
| PPh21 Check | Payroll tidak bisa dipay jika PPh21 belum approved |
| Role Check | Hanya role tertentu yang bisa melakukan aksi |

### Catatan Audit untuk Approval

- Setiap langkah approval tercatat di `approval_stages` + `audit_logs`
- Percobaan PIN salah juga tercatat sebagai log
- GeoFence violation tercatat
- User yang melakukan verify/approve/pay disimpan di kolom `verified_by`, `approved_by`, `paid_by`

---

# 7. SISTEM AUDIT TRAIL

## 7.1 Cara Kerja Hash Chain

Setiap audit log memiliki struktur rantai seperti blockchain:

```
Log 1: { id:1, user_id:1, action:"CREATE", ..., previous_hash:null, hash:HASH(Log1) }
Log 2: { id:2, user_id:2, action:"UPDATE", ..., previous_hash:HASH(Log1), hash:HASH(Log2+prev) }
Log 3: { id:3, user_id:1, action:"VERIFY", ..., previous_hash:HASH(Log2), hash:HASH(Log3+prev) }
...
```

Jika ada log yang diubah, hash-nya akan berbeda dan semua log setelahnya akan broken.

## 7.2 Semua Aksi yang Tercatat

| Kategori | Aksi |
|----------|------|
| Payroll | PAYROLL_GENERATE, PAYROLL_GENERATE_BULK, PAYROLL_UPDATE, PAYROLL_DELETE, PAYROLL_BULK_PAY |
| Approval | VERIFY, APPROVE, PAY |
| PIN | PIN_SETUP, PIN_CHANGE, PIN_VERIFY_FAILED, PIN_APPROVE_FAILED, PIN_PAY_FAILED |
| CRUD | CREATE, UPDATE, DELETE (untuk semua model) |

## 7.3 Cara Verifikasi Audit Log

1. Buka menu **"Audit Log"**
2. Klik **"Verify Chain Integrity"**
3. Sistem memeriksa:
   - Setiap log memiliki `previous_hash` yang cocok dengan hash log sebelumnya
   - Setiap log memiliki `hash` yang valid dari datanya
   - Tidak ada celah (missing ID) dalam rantai
4. Hasil: **"Chain is valid"** atau **"Chain is broken at log #X"**

## 7.4 Informasi yang Dicatat per Log

```
{
  "id": 12345,
  "user": {
    "id": 1,
    "name": "Super Admin",
    "email": "superadmin@penggajian.com",
    "role": "super_administrator"
  },
  "action": "VERIFY",
  "model": "Payroll",
  "model_id": 456,
  "description": "Super Admin memverifikasi payroll #456 - periode 2026-07",
  "old_values": { "status": "draft" },
  "new_values": { "status": "verified", "verified_by": 1, "verified_at": "2026-07-27T10:30:00Z" },
  "ip_address": "192.168.1.100",
  "user_agent": "Mozilla/5.0 ...",
  "hash": "$2y$10$...",
  "previous_hash": "$2y$10$...",
  "created_at": "2026-07-27T10:30:00.000Z"
}
```

---

# 8. MATRIKS AKSES LENGKAP

## 8.1 Menu Access Matrix

```
Role                  Dsh  Gaji PPh21 BPJS THR  Lmbr Prdkt Insnt Slip Pinjm Pgwai GrdGj AtLog Lain
──────────────────────────────────────────────────────────────────────────────────────────────────────
pegawai               V    X    X     X    X    X    X    X    O     X    X     X     X    X
kepala_kantor_kas     V    X    X     X    X    X    X    X    V     X    V     X     X    X
supervisor            V    V    X     X    X    V    X    X    V     X    V     X     X    X
kepala_cabang         V    V    X     X    X    X    X    X    V     V    V     X     X    X
kepala_divisi         V    V    X     X    X    V    V    X    V     X    V     X     X    X
hrd                   V    X    X     X    X    X    X    X    V     X    VCE   VCE   X    X
sdi                   V    X    X     X    X    X    X    X    V     X    VCE   VCE   X    X
accounting            V    VCE  VCE   VCE  VCE  X    X    X    V     VCE  X     X     X    X
finance               V    VCE  VCE   VCE  VCE  X    X    VCE  V     VCE  X     X     X    X
auditor_internal      V    V    V     V    V    X    X    X    V     X    V     X     V    X
spi                   V    V    V     V    V    X    X    X    V     X    V     X     V    X
it_administrator      V    X    X     X    X    X    X    X    V     X    VCE   X     V    VCE
direktur_operasional  V    V    X     V    X    V    V    X    V     V    V     X     X    X
direktur_bisnis       V    V    X     X    X    X    X    V    V     X    V     X     X    X
direktur_utama        V    V    V     V    V    V    V    V    V     V    V     X     V    X
komisaris             V    X    X     X    X    X    X    X    X     X    X     X     X    X
super_administrator   V    VCE  VCE   VCE  VCE  VCE  VCE  VCE  V     VCE  VCE   VCE   V    VCE
```

**Legend:** V = View | C = Create | E = Edit | D = Delete | X = No Access | O = Own Data Only

## 8.2 Approval Matrix

```
Role                  Verify  Approve  Pay
─────────────────────────────────────────────
super_administrator     ✅      ✅      ✅
direktur_utama         ✅      ✅      ✅
direktur_operasional   ✅      ✅      ✅
direktur_bisnis        ✅      ✅      ✅
kepala_divisi          ✅      ❌      ❌
kepala_cabang          ✅      ❌      ❌
supervisor             ✅      ❌      ❌
lainnya                ❌      ❌      ❌
```

---

# 9. ALUR GENERATE PAYROLL END-TO-END

> **Mulai v1.2:** alur input bersifat **sistematis** — pegawai WAJIB terdaftar di **Semua Gaji** periode tsb sebelum boleh diinput ke modul lain, dan Slip Gaji hanya bisa dibuat bila modul wajib sudah lengkap. Detail gating di §9.3.

## 9.1 Pipeline Lengkap

```
START OF PERIOD (setiap bulan)
  │
  ├── STEP 1: SETUP DATA MASTER (HRD/SDI)
  │       ├── Tambah/Edit pegawai (jika ada perubahan)
  │       ├── Update grade gaji
  │       └── Update posisi / struktur gaji
  │
  ├── STEP 2: DAFTARKAN PEGAWAI DI SEMUA GAJI (Accounting/Finance)  ← WAJIB PERTAMA
  │       ├── [Gaji] → Salary Groups (per periode)
  │       │   ├── Auto-fill dari grade/position (jika ada)
  │       │   └── Manual override jika diperlukan
  │       └── Tanpa ini, input modul berikut DITOLAK 422
  │
  ├── STEP 3: INPUT DATA PERIODE (Accounting/Finance)
  │       ├── [PPh21] → Perhitungan pajak
  │       │   ├── Auto-fill dari salary_groups
  │       │   └── Pilih metode (Progressive/TER/Fixed)
  │       ├── [BPJS] → Perhitungan BPJS
  │       │   ├── Auto-fill upah_sebulan
  │       │   └── Calculate all
  │       ├── [THR] → Input THR/Bonus (jika ada) + tombol Slip THR
  │       └── [Pinjaman] → Input pinjaman baru (jika ada)
  │
  ├── STEP 4: INPUT DATA OPERASIONAL (Supervisor/KaDiv)
  │       ├── [Absensi] → Input jumlah hadir, sakit, cuti
  │       │   └── Auto-fill tunj_per_hari dari grade
  │       └── [Lembur] → Input jam lembur
  │           └── Auto-hitung UU + Perusahaan + Bonus Makan
  │
  ├── STEP 5: INPUT INSENTIF (Finance/Marketing)
  │       ├── [Insentif Deposito] → Input per nasabah
  │       ├── [Insentif Produktivitas] → Input per nasabah
  │       └── [Insentif Tambahan] → Input bonus/reward/thr (jika ada)
  │
  ├── STEP 6: GENERATE SLIP GAJI (Accounting)
  │       ├── Generate individual: POST /api/payrolls/generate
  │       ├── Generate massal: POST /api/payrolls/generate-all
  │       ├── Sistem menolak 422 bila modul wajib belum lengkap
  │       │   (generate-all melewati pegawai belum lengkap & menyebut namanya)
  │       └── Sistem mengumpulkan data dari:
  │           ├── salary_groups → gaji pokok + tunjangan + potongan
  │           ├── pph21_calculations → pph_perbulan
  │           ├── bpjs_calculations → jht_pegawai + jp_pegawai
  │           ├── monthly_attendances → tunjangan absensi
  │           ├── overtimes → lembur + bonus_makan
  │           ├── incentives → insentif deposito
  │           ├── productivity_incentives → insentif produktivitas
  │           ├── loans → angsuran pinjaman
  │           └── insentif_tambahan → bonus/reward/thr
  │
  ├── STEP 7: APPROVAL WORKFLOW (3 Tahap)
  │       ├── VERIFY → Supervisor/KaDiv/KaCab/Direktur
  │       │   ├── Cek kebenaran data
  │       │   ├── Masukkan PIN 6 digit
  │       │   ├── Verifikasi GeoFence (GPS)
  │       │   └── Status → 'verified'
  │       │
  │       ├── APPROVE → Direktur Utama/Operasional/Bisnis
  │       │   ├── Cek data sudah verified
  │       │   ├── Masukkan PIN 6 digit
  │       │   ├── Verifikasi GeoFence (GPS)
  │       │   ├── Cek PPh21 sudah approved (khusus payroll)
  │       │   └── Status → 'approved'
  │       │
  │       └── PAY → Direktur Utama/Operasional/Bisnis
  │           ├── Cek data sudah approved
  │           ├── Masukkan PIN 6 digit
  │           ├── Verifikasi GeoFence (GPS)
  │           ├── Generate PDF slip + QR code
  │           └── Status → 'paid'
  │
  └── STEP 8: SELESAI & TERKUNCI
          ├── Pegawai bisa download/print slip PDF
          ├── Periode lampau yang sudah verified/approved/paid TERKUNCI
          │   (tidak bisa diinput/dihitung ulang — Period Lock)
          ├── Data payroll masuk ke history
          └── Semua langkah tercatat di audit_logs
```

## 9.2 Verifikasi Kelengkapan Data

Sebelum generate payroll, pastikan (aturan dari `SalaryCompletenessService`):

| Data | Wajib? | Jika Tidak Ada |
|------|--------|----------------|
| Salary Group periode ini | ✅ WAJIB | Error 422 "Salary Group not found" / "belum terdaftar di Semua Gaji" |
| PPh21 periode ini | ✅ WAJIB | Error 422 "modul belum lengkap" |
| BPJS periode ini | ✅ WAJIB | Error 422 "modul belum lengkap" |
| Absensi + Insentif (bulanan ATAU harian) | ✅ WAJIB | Error 422 "modul belum lengkap" |
| Detail Lembur | ✅ WAJIB | Error 422 "modul belum lengkap" |
| THR | ⚠️ bila ada data THR | Error 422 "modul belum lengkap" |
| Insentif Deposito | ⚠️ bila ada incentives | Error 422 "modul belum lengkap" |
| Pinjaman | ⚠️ bila ada pinjaman aktif | Error 422 "modul belum lengkap" |
| Productivity Incentive / Insentif Tambahan | ❌ Opsional | Tidak masuk insentif |

Indikator kelengkapan muncul di menu **Semua Gaji** (badge SIAP/DISETUJUI/KURANG, lihat §5.4).

## 9.3 Aturan Gating (Sistematis)

1. **Input modul** (PPh21, BPJS, Absensi, Lembur, THR, Insentif Deposito, Insentif Tambahan, Attendance) → ditolak 422 bila pegawai belum punya SalaryGroup periode tsb.
2. **Pinjaman** → ditolak bila pegawai belum pernah terdaftar di Semua Gaji.
3. **Generate slip** → ditolak bila modul wajib/opsional-relevan belum terisi; `generate-all` melewati pegawai belum lengkap dan menyebutkan namanya.
4. **Period Lock** → input & hitung ulang pada periode lampau yang sudah verified/approved/paid ditolak 422 agar konsisten dengan settingan lama.

## 9.4 Alur Slip THR

1. Data THR diinput di menu **THR** (terikat gating Semua Gaji).
2. THR masuk perhitungan sebagai *Insentif Tambahan* + diproses PPh21 → muncul di Semua Gaji / Slip Gaji reguler.
3. **Slip THR** (dokumen arsip terpisah): tombol **Slip** di menu THR, atau **Slip THR** di menu Slip Gaji → tampilan `ThrSlipView` → **Unduh PDF** / **Cetak**.

---

# 10. PEMECAHAN MASALAH UMUM

## 10.1 Login

| Masalah | Penyebab | Solusi |
|---------|----------|--------|
| Tidak bisa login | Email/password salah | Reset password via IT Admin |
| | Token expired | Login ulang |
| | Server error | Cek koneksi internet |
| "Email tidak ditemukan" | Akun belum dibuat | Hubungi Super Admin/IT Admin |
| Lupa password | - | Hubungi IT Admin untuk reset |

## 10.2 Data Tidak Muncul

| Masalah | Penyebab | Solusi |
|---------|----------|--------|
| Tabel kosong | Belum ada data di periode itu | Input data terlebih dahulu |
| | Filter periode salah | Periksa bulan/tahun filter |
| | Role tidak punya akses | Cek matrix akses |
| Data pegawai tidak muncul | Pegawai tidak aktif | Cek status is_active |
| | Filter search terlalu ketat | Hapus filter |

## 10.3 Approval Error

| Masalah | Penyebab | Solusi |
|---------|----------|--------|
| PIN salah | Lupa PIN | Ganti PIN di PIN Setup |
| | >3x gagal | Hubungi admin untuk reset |
| GeoFence error | Lokasi di luar radius | Pindah ke area kantor |
| Tombol Setujui/Tolak tidak muncul di Setting BPJS → Pending Approval | Bukan role direksi (hanya super_administrator & direktur_*) | Minta persetujuan ke direksi; non-direksi hanya dapat mengajukan perubahan |
| Perubahan setting BPJS tidak langsung aktif | Non-direksi → masuk antrian approval (status Pending) | Tunggu persetujuan direksi di sub-tab Pending Approval |
| Dasar hitung BPJS tidak sesuai harapan | Opsi "Custom" aktif tanpa komponen tercentang, atau nilai lama (`gaji`) | Centang komponen di tab Komponen Gaji / pilih opsi dasar yang tepat di tab Tarif BPJS |
| | GPS tidak aktif | Aktifkan GPS device |
| | Koordinat kantor salah | Update di Setting System |
| Tidak bisa approve | Status belum verified | Verify terlebih dahulu |
| | Role tidak punya hak | Cek matrix approval |
| Tidak bisa pay | PPh21 belum approved | Approve PPh21 dulu |
| | Status payroll belum approved | Approve payroll dulu |

## 10.4 Generate Payroll Error

| Masalah | Penyebab | Solusi |
|---------|----------|--------|
| Error 422 "Salary Group not found" | Pegawai tidak punya data di Semua Gaji periode tsb | Input salary group dulu (menu Semua Gaji) |
| Error 422 "belum terdaftar di menu Semua Gaji periode ..." | Input modul tanpa salary group periode tsb | Daftarkan pegawai di Semua Gaji periode tsb dulu |
| Error 422 "modul belum lengkap: PPh 21, BPJS, ..." | Ada modul wajib yang kosong saat generate | Lengkapi modul wajib (PPh21, BPJS, Absensi, Lembur) + opsional relevan |
| Error 422 "Periode X terkunci..." | Input/hitung ulang pada periode lampau yang sudah final | Hanya boleh lihat; lakukan koreksi via admin bila benar-benar perlu (batalkan/ubah status payroll) |
| Data tidak lengkap | Ada field yang 0 | Cek sumber data |
| Double data | Payroll sudah ada | Hapus payroll lama dulu |

## 10.5 PDF/Export Error

| Masalah | Penyebab | Solusi |
|---------|----------|--------|
| PDF tidak muncul | Popup blocker aktif | Nonaktifkan popup blocker |
| | Data terlalu besar | Export per filter yang lebih kecil |
| File corrupt | Download terputus | Coba lagi |
| QR code tidak muncul | Status belum paid | Bayar payroll dulu |

---

# 11. LAMPIRAN: API ENDPOINTS PER ROLE

## 11.1 Public (No Auth)

```
POST   /api/login
GET    /api/landing-content
GET    /api/settings
GET    /api/payrolls/slip/verify     (verifikasi keaslian slip via UUID)
```

## 11.2 All Authenticated Users

```
POST   /api/logout
POST   /api/logout-all
GET    /api/me
GET    /api/sessions
DELETE /api/sessions/{tokenId}
GET    /api/dashboard
PUT    /api/profile
GET    /api/payrolls/slip/pdf
GET    /api/payrolls/slip/pdf-with-names
GET    /api/pin/status
GET    /api/slip-pin/status
```

## 11.3 View Routes (17 roles + pegawai)

```
GET    /api/employees
GET    /api/employees/{id}
GET    /api/employees/{id}/settings
GET    /api/employees/{id}/calculate-salary
GET    /api/positions/list
GET    /api/positions/{id}
GET    /api/employees/{id}/riwayat/{type}
GET    /api/salary-tiers
GET    /api/salary-tiers/{id}
GET    /api/komponen-gaji
GET    /api/income-components
GET    /api/deduction-components
GET    /api/payroll-formulas
GET    /api/salary-increase-settings
GET    /api/salary-planning
GET    /api/dashboard-grade
GET    /api/grade-refs/scale
GET    /api/grade-refs/scale/{id}/history
GET    /api/grade-refs/position-allowances
GET    /api/grade-refs/tunj-pendidikan
GET    /api/grade-refs/tunj-masakerja
GET    /api/mapping-grade-jabatan
GET    /api/benefit-pegawai
GET    /api/salary-groups
GET    /api/pph21
GET    /api/pph21/{id}
GET    /api/thr
GET    /api/thr/{id}
GET    /api/pph21-component-mappings
GET    /api/bpjs
GET    /api/bpjs/{id}
GET    /api/bpjs-settings
GET    /api/bpjs-settings/{id}
GET    /api/attendances
GET    /api/monthly-attendances
GET    /api/incentives
GET    /api/overtimes
GET    /api/productivity-incentives
GET    /api/payrolls
GET    /api/payrolls/slip
GET    /api/payrolls/{id}
GET    /api/loans
GET    /api/loans/sisa-limit/{employee_id}
GET    /api/loans/{id}
```

## 11.4 Admin Write Routes

```
POST   /api/register
POST   /api/employees
POST   /api/employees/upload-foto
PUT    /api/employees/{id}
PUT    /api/employees/{id}/settings
DELETE /api/employees/{id}
POST   /api/salary-groups
PUT    /api/salary-groups/{id}
DELETE /api/salary-groups/{id}
POST   /api/salary-groups/calculate-all/{periode}
POST   /api/salary-groups/generate-next-period
POST   /api/pph21
PUT    /api/pph21/{id}
DELETE /api/pph21/{id}
POST   /api/pph21/generate-next-period
POST   /api/thr
PUT    /api/thr/{id}
DELETE /api/thr/{id}
PUT    /api/pph21-component-mappings/bulk
POST   /api/bpjs
PUT    /api/bpjs/{id}
DELETE /api/bpjs/{id}
POST   /api/bpjs/generate-next-period
POST   /api/bpjs/calculate-all
POST   /api/attendances
PUT    /api/attendances/{id}
DELETE /api/attendances/{id}
POST   /api/attendances/bulk
POST   /api/attendances/import
POST   /api/monthly-attendances
PUT    /api/monthly-attendances/{id}
DELETE /api/monthly-attendances/{id}
POST   /api/monthly-attendances/generate-next-period
POST   /api/incentives
PUT    /api/incentives/{id}
DELETE /api/incentives/{id}
POST   /api/overtimes
PUT    /api/overtimes/{id}
DELETE /api/overtimes/{id}
POST   /api/productivity-incentives
PUT    /api/productivity-incentives/{id}
DELETE /api/productivity-incentives/{id}
POST   /api/payrolls
PUT    /api/payrolls/{id}       (geo-fence)
DELETE /api/payrolls/{id}       (geo-fence)
POST   /api/payrolls/generate   (geo-fence)
POST   /api/payrolls/generate-all (geo-fence)
POST   /api/payrolls/publish-all  (geo-fence)
POST   /api/loans
PUT    /api/loans/{id}
DELETE /api/loans/{id}
POST   /api/positions
PUT    /api/positions/{id}
DELETE /api/positions/{id}
POST   /api/salary-tiers
PUT    /api/salary-tiers/{id}
DELETE /api/salary-tiers/{id}
POST   /api/grade-refs/scale
PUT    /api/grade-refs/scale/{id}
DELETE /api/grade-refs/scale/{id}
POST   /api/grade-refs/position-allowances
PUT    /api/grade-refs/position-allowances/{id}
DELETE /api/grade-refs/position-allowances/{id}
POST   /api/grade-refs/tunj-pendidikan
PUT    /api/grade-refs/tunj-pendidikan/{id}
DELETE /api/grade-refs/tunj-pendidikan/{id}
POST   /api/grade-refs/tunj-masakerja
PUT    /api/grade-refs/tunj-masakerja/{id}
DELETE /api/grade-refs/tunj-masakerja/{id}
POST   /api/komponen-gaji
PUT    /api/komponen-gaji/{id}
PATCH  /api/komponen-gaji/{id}/toggle-active
DELETE /api/komponen-gaji/{id}
POST   /api/income-components
PUT    /api/income-components/{id}
PATCH  /api/income-components/{id}/toggle-active
DELETE /api/income-components/{id}
POST   /api/deduction-components
PUT    /api/deduction-components/{id}
PATCH  /api/deduction-components/{id}/toggle-active
DELETE /api/deduction-components/{id}
POST   /api/payroll-formulas
PUT    /api/payroll-formulas/{id}
PATCH  /api/payroll-formulas/{id}/toggle-active
DELETE /api/payroll-formulas/{id}
POST   /api/salary-increase-settings
PUT    /api/salary-increase-settings/{id}
PATCH  /api/salary-increase-settings/{id}/toggle-active
DELETE /api/salary-increase-settings/{id}
POST   /api/mapping-grade-jabatan
PUT    /api/mapping-grade-jabatan/{id}
PATCH  /api/mapping-grade-jabatan/{id}/toggle-active
DELETE /api/mapping-grade-jabatan/{id}
POST   /api/benefit-pegawai
PUT    /api/benefit-pegawai/{id}
PATCH  /api/benefit-pegawai/{id}/toggle-active
DELETE /api/benefit-pegawai/{id}
POST   /api/employees/{id}/riwayat/{type}
PUT    /api/employees/{id}/riwayat/{type}/{riwayatId}
DELETE /api/employees/{id}/riwayat/{type}/{riwayatId}
POST   /api/bpjs-settings/bulk
PUT    /api/bpjs-settings/{id}
POST   /api/bpjs-settings/{id}/approval
```

## 11.5 Approval Routes (all geo-fenced)

```
POST   /api/approval/verify  → super_admin, dir_utama, dir_ops, dir_bisnis, ka_div, ka_cab, supervisor
POST   /api/approval/approve → super_admin, dir_utama, dir_ops, dir_bisnis
POST   /api/approval/pay     → super_admin, dir_utama, dir_ops, dir_bisnis
POST   /api/pin/setup        → super_admin, dir_utama, dir_ops, dir_bisnis, ka_div, ka_cab
POST   /api/pin/change       → super_admin, dir_utama, dir_ops, dir_bisnis, ka_div, ka_cab
```

## 11.6 Super Admin / IT Admin Only

```
GET    /api/landing-content/admin
PUT    /api/landing-content
POST   /api/settings/upload
PUT    /api/settings
```

## 11.7 Super Admin Only

```
GET    /api/users
GET    /api/audit-logs
GET    /api/audit-logs/verify-chain
GET    /api/audit-logs/{id}
```

---

# BAGIAN II — BLUEPRINT ARSITEKTUR LENGKAP

> Bagian ini merupakan penggabungan penuh `BLUEPRINT_SISTEM_PENGGAJIAN.md` (v1.1) ke dalam dokumen SOP, sebagai acuan pengembangan, maintenance, dan audit arsitektur. Bagian I di atas tetap menjadi panduan penggunaan per menu.

# 12. STRUKTUR DIREKTORI & ARSITEKTUR HIGH-LEVEL

## 12.1 Struktur Direktori

```
penggajian/
├── backend/                    # Laravel 12 API
│   ├── app/
│   │   ├── Http/
│   │   │   ├── Controllers/
│   │   │   │   └── Api/        # ±39 controller
│   │   │   │       ├── AuthController.php
│   │   │   │       ├── ApprovalController.php
│   │   │   │       ├── PayrollController.php
│   │   │   │       ├── EmployeeController.php
│   │   │   │       ├── SalaryGroupController.php
│   │   │   │       └── ...
│   │   │   └── Middleware/     # CheckRole, ScopePegawaiData,
│   │   │                       # GeoFence, AuditLog
│   │   ├── Models/             # 60+ model
│   │   ├── Services/           # PayrollService, PajakTERService,
│   │   │                       # PeriodLockService,
│   │   │                       # SalaryCompletenessService
│   │   ├── Traits/             # ScopesPegawaiData
│   │   └── ...
│   ├── routes/
│   │   └── api.php             # Semua route (prefix /api)
│   ├── database/
│   │   └── migrations/         # ~100 migration (+ seeders)
│   └── bootstrap/app.php       # Alias middleware
│
├── frontend-web/               # React SPA
│   └── src/
│       ├── App.tsx             # Routing + guards (ProtectedRoute, RoleRoute)
│       ├── pages/              # 20+ halaman
│       ├── components/         # Komponen UI (ThrSlipView, tab BPJS, dll)
│       ├── contexts/           # AuthContext, ToastContext
│       ├── hooks/              # usePermission, useSettings
│       ├── services/           # api.ts (axios)
│       └── types/              # Tipe TypeScript
│
└── frontend/                   # Flutter mobile
```

## 12.2 Diagram Arsitektur High-Level

```
┌─────────────────────────────────────────────────────────────┐
│                         CLIENT                              │
│  ┌──────────────┐   ┌──────────────┐    ┌─────────────────┐ │
│  │  React SPA   │   │   Flutter    │    │ External Tool   │ │
│  │   (Web)      │   │   (Mobile)   │    │ (Excel/PDF)     │ │
│  └──────┬───────┘   └──────┬───────┘    └────────┬────────┘ │
│         │        Bearer Token          JSON       │          │
└─────────┼──────────────────────────────┼───────────┼─────────┘
          ▼                              ▼           ▼
┌──────────────────────────────────────────────────────────────┐
│                         API GATEWAY                          │
│                    Laravel /api routes                       │
│  Middleware: throttle, auth:sanctum, role, scope-pegawai,    │
│             geo-fence, audit                                 │
├──────────────────────────────────────────────────────────────┤
│  Controllers (±39)              Services                     │
│  ├─ Auth / User Mgmt            ├─ PayrollService            │
│  ├─ Payroll / Payslip           ├─ PajakTERService           │
│  ├─ Master data                 ├─ BpjsCalculation           │
│  ├─ Grade & Salary Tier         ├─ PeriodLockService         │
│  ├─ Approval / Audit            └─ SalaryCompletenessService │
│  └─ Settings / Landing                                       │
├──────────────────────────────────────────────────────────────┤
│                  ORM Eloquent Models (60+)                   │
├──────────────────────────────────────────────────────────────┤
│                      MySQL / MariaDB                         │
│              (~100 tabel: payrolls, salary_groups,           │
│               employees, positions, grade_scale_refs,        │
│               audit_logs, ...)                               │
└──────────────────────────────────────────────────────────────┘
```

## 12.3 Pola Request–Response

- Setiap request terproteksi membawa header `Authorization: Bearer <token>` (Sanctum personal access token).
- Backend mengembalikan JSON terstruktur; error dibungkus custom exception handler (401/404/405/422/429/500).
- Throttle diterapkan pada seluruh grup API; khusus `/login` memakai `throttle:login`.

---

# 13. MODEL DATA & RELASI (60+ MODEL)

## 13.1 Kelompok Inti Keuangan

| Model | Tabel | Relasi Utama |
|-------|-------|--------------|
| `Payroll` | payrolls | employee(), approvalStages() |
| `SalaryGroup` | salary_groups | employee() |
| `PPH21Calculation` | pph21_calculations | employee() |
| `PPH21TerCalculation` | pph21_ter_calculations | employee() |
| `BpjsCalculation` | bpjs_calculations | employee() |
| `Loan` | loans | employee() |
| `Thr` | thr | employee() |

## 13.2 Model Operasional & Kepegawaian

| Model | Tabel | Relasi Utama |
|-------|-------|--------------|
| `Employee` | employees | user(), jobPosition(), atasanLangsung(), subordinates(), 16 riwayat |
| `User` | users | employee() (HasOne) |
| `Position` | positions | employees(), salaryTiers() |
| `Attendance` | attendances | employee() |
| `MonthlyAttendance` | monthly_attendances | employee() |
| `Incentive` | incentives | employee() |
| `ProductivityIncentive` | productivity_incentives | employee() |
| `InsentifTambahan` | insentif_tambahan | employee() |
| `Overtime` | overtimes | employee() |

## 13.3 Master & Referensi Grade

| Model | Tabel |
|-------|-------|
| `SalaryTier` (+ History) | salary_tiers, salary_tier_histories |
| `GradeScaleRef` | grade_scale_refs |
| `GradeApproval` | grade_approvals |
| `PositionAllowance` | position_allowances |
| `TunjPendidikanRef` | tunj_pendidikan_refs |
| `TunjMasakerjaRef` | tunj_masakerja_refs |
| `MappingGradeJabatan` | mapping_grade_jabatan |
| `BenefitPegawai` | benefit_pegawai |
| `KomponenGaji` | komponen_gaji |
| `IncomeComponent` | income_components |
| `DeductionComponent` | deduction_components |
| `PayrollFormula` | payroll_formulas |
| `SalaryIncreaseSetting` | salary_increase_settings |

## 13.4 Audit, Approval & Setting

| Model | Tabel |
|-------|-------|
| `AuditLog` | audit_logs |
| `ApprovalStage` | approval_stages |
| `Setting` | settings |
| `BpjsSetting` | bpjs_settings |
| `AbsensiInsentifSetting` | absensi_insentif_settings |
| `OvertimeSetting` | overtime_settings |
| `InsentifDepositoSetting` | insentif_deposito_settings |
| Setting approval/audit per modul | *_setting_approvals / *_audit_logs |

## 13.5 Riwayat Karyawan (16 Tabel)

riwayat_jabatan, riwayat_grade, riwayat_gaji, riwayat_pendidikan, riwayat_pelatihan, riwayat_sertifikasi, riwayat_organisasi, riwayat_penghargaan, riwayat_prestasi, riwayat_promosi, riwayat_mutasi, riwayat_sp, riwayat_disiplin, riwayat_penilaian, riwayat_kontrak, riwayat_mcu

## 13.6 Diagram Relasi Inti

```
users ──(1:1)── employees ──(many)── salary_groups
  │                 │                  payrolls
  │                 │                  pph21_calculations
  │                 │                  bpjs_calculations
  │                 │                  attendances /
  │                 │                  monthly_attendances
  │                 │                  overtimes
  │                 │                  incentives
  │                 │                  productivity_incentives
  │                 │                  insentif_tambahan
  │                 │                  thr
  │                 │                  loans
  │                 │
  │                 └──(N:1)── positions
  │                                └──(1:N)── salary_tiers
  │                                └──(N:N)── grade_scale_refs (via mapping)
  │
  └──────(1:1)── employee (user_id)
```

---

# 14. SKEMA DATABASE (TABEL UTAMA)

### employees
- Kunci: `id` (PK), `nik` (unik)
- Identitas: nip, nama, jenis_kelamin, tempat/tanggal lahir, agama, status_perkawinan, pendidikan, alamat, kontak
- Kepegawaian: position (text) + position_id, grade, employment_status, status_pegawai/status_kerja, dept, unit_kerja, cabang, lokasi, shift, atasan_langsung_id
- Kontrak: join_date, tanggal_pkwt/tetap/keluar/pensiun, masa_percobaan/kontrak
- Keuangan: bank_name, bank_account, npwp, ptkp_status, potong_zakat, saldo_limit_qardhul, gaji_pokok, seluruh komponen tunj_* / pot_*, tunjangan_jabatan/tetap

### payrolls
- Kolom: `employee_id, periode, total_pendapatan, total_potongan, gaji_bersih, detail_pendapatan (JSON), detail_potongan (JSON), status ENUM(draft,verified,approved,paid), verified_by/at, approved_by/at, paid_by/at, uuid UNIQUE, notes`
- UNIQUE constraint `(employee_id, periode)`; SoftDeletes.

### salary_groups
- Kolom: `employee_id, periode, gaji_pokok, tunj_* (11 komponen), total_bruto, pot_angsuran, pot_pph, pot_bpjs, bpjs_pegawai, total_potongan, take_home_pay, status, verified_by/at, approved_by/at`
- UNIQUE `(employee_id, periode)`; SoftDeletes. Atribut turunan API: `modul`, `kelengkapan`, total pendapatan/potongan/gaji bersih hasil hitung ulang modul.

### pph21_calculations
- Rincian penuh: `gaji_bruto, pph_lapisan_1..5, total_pph_terutang, pph_perbulan, metode, sumber_data(JSON), version, calculated_by/at, biaya_jabatan(_rutin/_thr), iuran_*`

### pph21_ter_calculations
- Kolom: `metode, kategori_ter, gaji_bruto, tarif_efektif, pph_ter, total_ter_jan_to_nov, pph_progresif_setahun, pph_desember, total_pph_setahun, biaya_jabatan, iuran_pensiun, penghasilan_netto_setahun, ptkp, pkp`

### bpjs_calculations
- Kolom: `upah_sebulan, jht_perusahaan, jkk_jkm_perusahaan, jp_perusahaan, jpk_perusahaan, jp_pegawai, jht_pegawai, total_tunjangan, total_iuran`

### loans
- Kolom: `employee_id, jenis_pinjaman, total_pinjaman, angsuran_perbulan, total_terbayar, tenor, sisa_angsuran, status`, keperluan, saldo_limit

### thr
- Kolom: `employee_id, periode, jumlah, tanggal_bayar, status (pending/dibayar/dibatalkan), keterangan, created_by, verified_by/at`
- Slip THR tersedia via `GET /api/thr/{thr}/slip` (tampilan + unduh PDF + cetak).

### monthly_attendances
- Kolom: `employee_id, periode, hadir, sakit, izin, alpha, cuti, jam_lembur + jumlah_*, tunj_per_hari, total_diterima, verified_by`

### audit_logs
- Kolom: `user_id, action, model_type, model_id, description, old_values(JSON), new_values(JSON), ip_address, user_agent, hash, previous_hash`
- **Tidak bisa di-delete** — hook `deleting()` melakukan `abort(403)`.

### approval_stages
- Kolom: `approvable_type/id (morphs), user_id, stage (verify/approve/paid), status, security_pin_verified, ip_address, latitude, longitude, notes`

### settings
- Struktur key/value. Memuat `company_*`, `max_sessions_per_user`, `geo_fencing_*`, `role_permissions (JSON)`, `landing_page (JSON)`, logo/favicon.

---

# 15. DETAIL MIDDLEWARE & KEAMANAN BACKEND

Melengkapi §1.2 (4 Layer Keamanan), berikut detail middleware pada `bootstrap/app.php` + `routes/api.php`:

## 15.1 Middleware Kustom

| Middleware | Alias | Fungsi |
|------------|-------|--------|
| `CheckRole` | `role` | Return 403 jika role user tidak terdaftar pada route |
| `ScopePegawaiData` | `scope-pegawai` | Merge `employee_id` user ke request untuk role `pegawai` (isolasi data sendiri) |
| `GeoFence` | `geo-fence` | Validasi Haversine distance koordinat user vs kantor ≤ radius setting (default 100 m); dipakai pada seluruh aksi payroll sensitif & approval |
| `AuditLog` | `audit` | Otomatis mencatat POST/PUT/PATCH/DELETE ke `audit_logs` (action CREATE/UPDATE/DELETE) |

## 15.2 Autentikasi Sanctum

- Personal access token `Bearer`, berlaku **24 jam**.
- Pruning token expired dilakukan saat login.
- Batas maksimum session per user via setting (`max_sessions_per_user`, default 3).
- Endpoint session: `GET /api/sessions`, `DELETE /api/sessions/{tokenId}`, `POST /api/logout-all`.

## 15.3 Otorisasi PIN

- PIN 6 digit disimpan sebagai bcrypt hash pada record user.
- Wajib untuk aksi verify/approve/pay (`ApprovalController`) — kegagalan tercatat sebagai log `PIN_*_FAILED`.
- Setup/ganti PIN hanya untuk role pemegang hak approval (lihat §11.5).

## 15.4 Integritas Audit Log (Anti-Manipulasi)

- Setiap log menyimpan payload (user, action, model, description, old/new values, IP, user agent) → `hash = bcrypt(payload)`, `previous_hash = hash log sebelumnya`.
- `verifyChain()` memeriksa `hash_valid` dan `chain_valid` untuk seluruh rantai; satu log yang dimodifikasi membuat rantai berikutnya tidak valid.
- Hook `deleting()` pada model AuditLog melakukan `abort(403)` → log tidak dapat dihapus via aplikasi.

---

# 16. SETTINGS & KONFIGURASI SISTEM

## 16.1 System Settings (key/value — tabel `settings`)

| Key | Default/Keterangan |
|-----|--------------------|
| company_name / address / phone / email / website | Identitas perusahaan |
| max_sessions_per_user | 3 |
| geo_fencing_enabled | enable/disable validasi GPS approval |
| office_latitude / office_longitude | Koordinat kantor |
| geo_radius_meters | 100 |
| logo / logo_light / favicon | Upload base64 via `POST /settings/upload` |
| role_permissions (legacy JSON) | Kini dikelola via `/permissions/*` (§5.15) |
| landing_page (JSON) | hero, stats, products, services, steps, download, cta, blogs |

**Period Lock:** service `PeriodLockService` mengunci periode lampau yang sudah memiliki payroll final (verified/approved/paid) — input & hitung ulang ditolak 422 (detail §9.3). Belum ada kolom `effective_date` per setting (**Fase 2 belum diimplementasikan**) — konsistensi periode lampau dijaga lewat period lock.

## 16.2 Settings Modul (dengan Approval Terpisah)

| Tabel Setting | Isi | Approval & Audit |
|---------------|-----|------------------|
| `bpjs_settings` | Tarif JHT/JKK/JKM/JP/JPK (perusahaan/pegawai), dasar hitung, tambahan tetap, cap `max_wage`, pembulatan | `bpjs_setting_approvals` + `bpjs_audit_logs`; alur di §5.13 |
| `overtime_settings` | Divisor & multiplier UU/perusahaan | `*_setting_approvals` + `*_audit_logs` |
| `absensi_insentif_settings` | Tunj_per_hari, transport, rate nasabah | idem |
| `insentif_deposito_settings` | Rate default/min/max, pembagi/tahun | idem |

## 16.3 Backlog Fase 2 (Belum Diimplementasikan)

- Kolom `effective_date` pada setting (`bpjs_settings`, `overtime_settings`, `absensi_insentif_settings`, `pph21_component_mappings`, `payroll_formulas`) + unique per `(key, effective_date)`.
- Penyimpanan setting sebagai **versi baru** (bukan update in-place) saat approval.
- Pembacaan setting aware-periode (`loadSettings($periode)`, `calcSetting($periode)`, `AbsensiInsentifSetting::values($periode)`, mapping PPh21 per periode).
- UI frontend untuk memilih/menampilkan effective_date + riwayat versi setting.

---

# 17. ARSITEKTUR FRONTEND REACT WEB

## 17.1 Fondasi

- Vite SPA, React Router v6 (BrowserRouter), provider Auth + Toast.
- Routing guard: `ProtectedRoute` (cek token) + `RoleRoute` (cek role) di `App.tsx`.
- Auth via `AuthContext` (token di `localStorage('auth_token')`).
- Axios instance di `services/api.ts`: baseURL `/api`, interceptor header `Bearer`, respons 401 → auto logout.
- Permission hook `usePermission.ts`: `hasMenu()`, `can()`, `isAtLeast()`, `ROLE_LABELS`, `ROLE_LEVELS`; permission server (`serverPerms`) digabung dengan nilai hardcoded dari flag `role_permissions`.

## 17.2 Peta Route & Halaman

| Route | Page | Fungsi |
|-------|------|--------|
| `/` | LandingPage | Landing (public) |
| `/login` | LoginPage | Login |
| `/dashboard` | DashboardPage | Ringkasan eksekutif |
| `/gaji` | SalaryPage | Salary groups + badge kelengkapan |
| `/pph21` | PPH21Page | Pajak |
| `/thr` | ThrPage | THR/Bonus + Slip THR |
| `/bpjs` | BpjsPage | BPJS (8 tab termasuk Setting BPJS) |
| `/produktivitas` | ProductivityPage | Absensi + insentif produktivitas |
| `/lembur` | OvertimePage | Detail lembur + setting |
| `/insentif` | IncentivePage | Insentif deposito + setting |
| `/slip-gaji` | PaySlipPage | Slip PDF + Slip THR |
| `/pinjaman` | LoanPage | Pinjaman |
| `/pegawai` | EmployeePage | Data pegawai (16 tab riwayat) |
| `/grade-gaji` | GradeGajiPage | Grade & struktur gaji (13 tab, halaman terbesar ±4471 baris) |
| `/audit-log` | AuditLogPage | Audit trail + verifikasi chain |
| `/lainnya` | MorePage | Setting sistem, user mgmt, landing editor, Hak Akses Role |
| `/pin-setup` | PinSetupPage | PIN approval |
| `/profil` | ProfilePage | Profil user |

**Komponen slip THR:** `ThrSlipView.tsx` — card slip + unduh PDF (jsPDF/autotable: QR, watermark, tabel rincian) + `window.print()`. Diakses dari tombol **Slip** (ThrPage) dan **Slip THR** (PaySlipPage dashboard & header detail via `thrMap`). Slip gaji reguler tetap memproses THR via Insentif Tambahan + PPh21.

**Catatan:** Terdapat halaman orphan (`PajakPage`, `InsentifTambahanPage`, `SettingPegawaiPage`) yang tidak terdaftar di routing — lihat rekomendasi §20.

---

# 18. APLIKASI MOBILE FLUTTER

- Berada di direktori `frontend/` (pubspec.yaml, analysis_options.yaml).
- Package Flutter mendukung platform Windows + Android.
- Terpisah dari aplikasi web; bergantung pada **API backend yang sama** (autentikasi & otorisasi identik dengan web).
- Perubahan permission/role di backend otomatis berlaku juga di mobile karena otorisasi sentral di middleware.

---

# 19. DEPLOYMENT & LINGKUNGAN

| Komponen | Lokasi | Langkah |
|----------|--------|---------|
| Backend | `backend/` | `composer install` → set `.env` DB → `php artisan migrate --seed` → `php artisan serve` |
| Frontend Web | `frontend-web/` | `npm install` → `npm run dev` (Vite port 3000) |
| Mobile | `frontend/` | `flutter run` / `flutter build` |
| Database | MySQL/MariaDB (XAMPP) | Pastikan kredensial `.env` sesuai |

- **Proxy dev:** Vite mengarahkan `/api` → backend Laravel.
- **Akun default seeder:** superadmin@, hrd@, accounting@, dst — password `password`. ⚠️ **WAJIB diganti** pada environment produksi (lihat §20 temuan no. 6).
- Backup database terjadwal sangat disarankan (payroll & salary_groups memakai SoftDeletes; data historis bersifat permanen secara bisnis).

---

# 20. POTENSI KELEMAHAN & REKOMENDASI AUDIT

Checklist untuk auditor saat menilai sistem (temuan dari analisis kode sumber):

| No | Temuan | Rekomendasi |
|----|--------|-------------|
| 1 | `role` disimpan sebagai string pada kolom `users.role` | Pertimbangkan relasi role tersentral atau enum ketat + validasi |
| 2 | Halaman orphan (`PajakPage`, `InsentifTambahanPage`, `SettingPegawaiPage`) tidak terdaftar di routing | Aktifkan atau hapus dari `src/pages` |
| 3 | Route admin write masih menyebut role `hrd_administrator` yang tidak ada di daftar 17 role | Konsistenkan nama role di seluruh layer |
| 4 | Hanya `PUT`/`DELETE` payroll yang geo-fence; sebagian endpoint create sensitif belum | Pastikan seluruh aksi sensitif memakai geo-fence |
| 5 | Data historis payroll/salary_groups bersifat permanen (soft delete) | Aktifkan soft-delete konsisten + backup DB terjadwal |
| 6 | Akun default seeder password `password`; pastikan secret tidak pernah di-log/tampil | Uji pentest autentikasi & otorisasi; ganti semua default |
| 7 | Landing content & settings bisa diubah via `PUT /settings` tanpa approval | Tambahkan approval / pembatasan akses untuk aksi sensitif |
| 8 | Belum semua controller memanggil `PeriodLockService::guard()` & `SalaryCompletenessService` secara konsisten | Standardisasi pemanggilan gate pada seluruh controller write |
| 9 | Sebagian nilai agregat (kolom `kelengkapan`, total Semua Gaji) dihitung ulang di frontend | Pindahkan perhitungan final ke backend agar konsisten |

---

# 21. RIWAYAT VERSI DOKUMEN & PEMETAAN RILIS APLIKASI

## 21.1 Riwayat Versi Dokumen Ini

| Versi | Tanggal | Ringkasan |
|-------|---------|-----------|
| 1.0 – 1.3 | 2026 | Dokumen awal SOP audit; penyempurnaan bertahap mengikuti implementasi (Period Lock, Hak Akses Role, kolom modul Semua Gaji, Slip THR, gating kelengkapan — lihat UPDATE.MD). |
| 1.4 | Agustus 2026 | Sinkron implementasi modul BPJS: tombol Setujui/Tolak Pending Approval (role dari `usePermission().role`), Dasar Perhitungan konsisten frontend↔backend (`resolveDasar`), Komponen Gaji custom aktif, Pembulatan di backend, Rumus dinamis, Setting Modul terintegrasi (§5.13). |
| **2.0** | Agustus 2026 | **Gabungan lengkap BLUEPRINT_SISTEM_PENGGAJIAN.md v1.1** → dokumen tunggal: Bagian I SOP (§1–§11) + Bagian II Blueprint (§12–§21): struktur direktori, arsitektur high-level, model data & relasi, skema DB, middleware & keamanan detail, settings & konfigurasi + backlog Fase 2, frontend React, Flutter, deployment, kelemahan & rekomendasi audit, riwayat versi. |

## 21.2 Pemetaan Rilis Aplikasi (dari UPDATE.MD)

| Rilis App | Tanggal | Fitur Utama |
|-----------|---------|-------------|
| v1.0.0 | 2026-08-11 | Period Lock Fase 1 (`PeriodLockService`) — kunci periode lampau final |
| v1.0.1 | 2026-08-11 | Hak Akses Role di Setting System (12 role × 3 grup menu, `/permissions/*`) |
| v1.0.2 | 2026-08-12 | Semua Gaji: kolom modul + hitung ulang frontend |
| v1.0.3 | 2026-08-13 | Slip THR (tampilan + PDF jsPDF + cetak) |
| v1.1.0 | 2026-08-13 | Alur sistematis & gating kelengkapan modul (`SalaryCompletenessService`), badge SIAP/DISETUJUI/KURANG |

Urutan implementasi aplikasi: **Period Lock → Hak Akses Role → Semua Gaji modul → Slip THR → Gating Kelengkapan**. Rincian per-file ada di `UPDATE.MD`.

---

*Dokumen gabungan (SOP Penggunaan untuk Audit + Blueprint Arsitektur Lengkap) ini disusun berdasarkan analisis kode sumber sistem penggajian PT BPRS Mitra Agro Usaha (backend Laravel 12, frontend-web React 18, frontend mobile Flutter).*  
*Mencakup: seluruh role, menu, alur bisnis, API endpoints, struktur data, keamanan, konfigurasi, dan deployment sesuai implementasi terbaru.*  
*Versi 2.0 — Agustus 2026*
