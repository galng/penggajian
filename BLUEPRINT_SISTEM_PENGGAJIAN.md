# BLUEPRINT ARSITEKTUR SISTEM PENGGAJIAN
## PT BPRS Mitra Agro Usaha

**Versi:** 1.1
**Tanggal:** Agustus 2026
**Basis Analisis:** Kode sumber aktual (backend + frontend-web + frontend mobile)
**Tujuan:** Dokumentasi menyeluruh arsitektur sistem sebagai acuan pengembangan, maintenance, dan audit.

> **Pembaruan v1.1:** penambahan *alur sistematis* dengan gating kelengkapan modul (SalaryCompletenessService), *Period Lock* (PeriodLockService), *Slip THR*, kolom modul & hitung ulang di Semua Gaji, dan *Hak Akses Role* di Setting System.

---

# DAFTAR ISI

1. [Ringkasan Eksekutif](#1-ringkasan-eksekutif)
2. [Arsitektur Teknologi](#2-arsitektur-teknologi)
3. [Struktur Direktori](#3-struktur-direktori)
4. [Model Data & Relasi](#4-model-data--relasi)
5. [Skema Database (Tabel Utama)](#5-skema-database-tabel-utama)
6. [API Endpoints](#6-api-endpoints)
7. [Keamanan & Autentikasi](#7-keamanan--autentikasi)
8. [Model Otorisasi & Role](#8-model-otorisasi--role)
9. [Alur Bisnis Payroll](#9-alur-bisnis-payroll)
10. [Sistem Approval & Audit Trail](#10-sistem-approval--audit-trail)
11. [Arsitektur Frontend](#11-arsitektur-frontend)
12. [Settings & Konfigurasi](#12-settings--konfigurasi)
13. [Aplikasi Mobile](#13-aplikasi-mobile)
14. [Deployment & Lingkungan](#14-deployment--lingkungan)
15. [Potensi Kelemahan & Rekomendasi](#15-potensi-kelemahan--rekomendasi)
16. [Catatan Rilis v1.1](#16-catatan-rilis-v11)

---

# 1. RINGKASAN EKSEKUTIF

Sistem Penggajian PT BPRS Mitra Agro Usaha adalah aplikasi payroll terdistribusi dengan tiga frontend (web, mobile) dan satu backend API. Sistem dilengkapi workflow approval 3 tahap (verify → approve → pay), perhitungan PPh21 (progressive & TER), BPJS, lembur, insentif, pinjaman, dan audit trail berantai-hash (blockchain-style) untuk integritas data.

| Aspek | Nilai |
|-------|-------|
| Pola arsitektur | Monolitik (Laravel API) + SPA frontend |
| Backend | Laravel 12 (PHP ≥ 8.2) |
| Frontend Web | React 18 + TypeScript + Vite 5 |
| Frontend Mobile | Flutter (Dart) |
| Database | MySQL / MariaDB |
| Auth | Laravel Sanctum (token, 24 jam) |
| PDF | Laravel DomPDF (backend) + jsPDF (frontend) |
| Audit | Hash chain bcrypt di `audit_logs` |
| Jumlah model | 60+ |
| Jumlah tabel | ~100 |
| Jumlah role | 17 |

---

# 2. ARSITEKTUR TEKNOLOGI

## 2.1 Stack Per Layer

| Layer | Teknologi | Versi | Catalan |
|-------|-----------|-------|---------|
| Frontend Web | React + TypeScript + Vite | ^18.2 / ^6.0.3 / ^5.1.0 | SPA, BrowserRouter |
| Frontend Mobile | Flutter | - | Folder `frontend` |
| Backend API | Laravel | ^12.0 | - |
| PHP | PHP | ^8.2 | Wajib |
| Database | MySQL / MariaDB | - | via XAMPP |
| Auth | Laravel Sanctum | ^4.3 | Personal access token |
| PDF (backend) | laravel-dompdf | ^3.1 | Slip gaji + QR |
| PDF (frontend) | jsPDF + autotable | - | Export |
| Excel (frontend) | SheetJS (xlsx) | - | Export |
| QR Code | qrcode | - | Slip gaji |
| PDF parser | pdfjs-dist | - | Import fingerprint |

## 2.2 Arsitektur High-Level

```
┌─────────────────────────────────────────────────────────────┐
│                         CLIENT                              │
│  ┌──────────────┐   ┌──────────────┐    ┌─────────────────┐ │
│  │  React SPA   │   │   Flutter    │    │ External Tool  │ │
│  │   (Web)      │   │   (Mobile)   │    │ (Excel/PDF)    │ │
│  └──────┬───────┘   └──────┬───────┘    └────────┬────────┘ │
│         │         Bearer Token         JSON       │         │
└─────────┼──────────────────────────────┼───────────┼─────────┘
          ▼                              ▼           ▼
┌──────────────────────────────────────────────────────────────┐
│                         API GATEWAY                          │
│                    Laravel /api routes                       │
│  Middleware: throttle, auth:sanctum, role, scope-pegawai,    │
│             geo-fence, audit                                │
├──────────────────────────────────────────────────────────────┤
│  Controllers (39)         Services                          │
│  ├─ Auth/User Mgmt         ├─ PayrollService                 │
│  ├─ Payroll/Payslip        ├─ PajakTERService                │
│  ├─ Master data            └─ BpjsCalculation                │
│  ├─ Grade & Salary Tier                                     │
│  ├─ Approval/Audit                                          │
│  └─ Settings/Landing                                         │
├──────────────────────────────────────────────────────────────┤
│                    ORM Eloquent Models (60)                  │
├──────────────────────────────────────────────────────────────┤
│                     MySQL / MariaDB                          │
│                (~100 tabel: payrolls, salary_groups,          │
│                 employees, positions, grade_scale_refs,      │
│                 audit_logs, ...)                            │
└──────────────────────────────────────────────────────────────┘
```

## 2.3 Pola Request-Response

- Setiap request `Authorization: Bearer <token>`
- Backend mengembalikan JSON terstruktur `ApiResponse<T>`
- Error dibungkus custom exception handler (404/405/422/429/401/500)
- Throttle diterapkan pada seluruh grup API; khusus `/login` throttle:login

---

# 3. STRUKTUR DIREKTORI

```
penggajian/
├── backend/                    # Laravel 12 API
│   ├── app/
│   │   ├── Http/
│   │   │   ├── Controllers/
│   │   │   │   └── Api/        # 39 controller
│   │   │   │       ├── AuthController.php
│   │   │   │       ├── ApprovalController.php
│   │   │   │       ├── PayrollController.php
│   │   │   │       ├── EmployeeController.php
│   │   │   │       ├── SalaryGroupController.php
│   │   │   │       └── ...
│   │   │   └── Middleware/     # CheckRole, ScopePegawaiData,
│   │   │                       # GeoFence, AuditLog
│   │   ├── Models/             # 60 model
│   │   ├── Services/           # PayrollService, PajakTERService,
│   │   │                       # PeriodLockService, SalaryCompletenessService
│   │   ├── Traits/             # ScopesPegawaiData
│   │   └── ...
│   ├── routes/
│   │   └── api.php             # Semua route (prefix /api)
│   ├── database/
│   │   └── migrations/         # ~100 migration
│   └── bootstrap/app.php       # Alias middleware
│
├── frontend-web/               # React SPA
│   └── src/
│       ├── App.tsx             # Routing + guards
│       ├── pages/              # 20+ halaman
│       ├── components/         # UI atur
│       ├── contexts/           # AuthContext, ToastContext
│       ├── hooks/              # usePermission, useSettings
│       ├── services/           # api.ts (axios)
│       └── types/              # Tipe TypeScript
│
└── frontend/                   # Flutter mobile
```

---

# 4. MODEL DATA & RELASI

## 4.1 Ringkasan Model (60 Model)

### Kelompok Inti Keuangan
| Model | Tabel | Relasi Utama |
|-------|-------|-------------|
| `Payroll` | payrolls | employee(), approvalStages() |
| `SalaryGroup` | salary_groups | employee() |
| `PPH21Calculation` | pph21_calculations | employee() |
| `PPH21TerCalculation` | pph21_ter_calculations | employee() |
| `BpjsCalculation` | bpjs_calculations | employee() |
| `Loan` | loans | employee() |
| `Thr` | thr | employee() |

### Model | Tabel | Relasi |
|------|------|--------|
| `Employee` | employees | user(), jobPosition(), atasanLangsung(), subordinates(), 16 riwayat |
| `User` | users | employee() (HasOne) |
| `Position` | positions | employees(), salaryTiers(), perusahaan |
| `Attendance` | attendances | employee() |
| `MonthlyAttendance` | monthly_attendances | employee() |
| `Incentive` | incentives | employee() |
| `ProductivityIncentive` | productivity_incentives | employee() |
| `InsentifTambahan` | insentif_tambahan | employee() |
| `Overtime` | overtimes | employee() |

### Master & Referensi Grade
| Model | Tabel |
|-------|-------|
| `SalaryTier` (+ History) | salary_tiers, salary_tier_histories |
| `GradeScaleRef` (= Address) | grade_scale_refs |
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

### Audit & Approval & Setting
| Model | Tabel |
|-------|-------|
| `AuditLog` | audit_logs |
| `ApprovalStage` | approval_stages |
| `Setting` | settings |
| `BpjsSetting` | bpjs_settings |
| `AbsensiInsentifSetting` | absensi_insentif_settings |
| `OvertimeSetting` | overtime_settings |
| `InsentifDepositoSetting` | insentif_deposito_settings |
| *Setting approval/audit | *_setting_approvals / *_audit_logigs |

### Riwayat Karyawan (16 tabel)
riwayat_jabatan, riwayat_grade, riwayat_gaji, riwayat_pendidikan, riwayat_pelatihan, riwayat_sertifikasi, riwayat_organisasi, riwayat_penghargaan, riwayat_prestasi, riwayat_promosi, riwayat_mutasi, riwayat_sp, riwayat_disiplin, riwayat_penilaian, riwayat_kontrak, riwayat_mcu

## 4.2 Diagram Relasi Inti

```
users ──(1:1)── employees ──(many)── salary_groups
  │                 │                  payrolls
  │                 │                  pph21_calculations
  │                 │                  bpjs_calculations
  │                 │                  annual_attendances
  │                 │                  overtimes
  │                 │                  incentives
  │                 │                  loans
  │                 │                  productivity_incentives
  │                 │                  insentif_tambahan
  │                 │
  │                 └──(N:1)── positions
  │                                └──(1:N)── salary_tiers
  │                                └──(N:N)── grade_scale_refs (via mapping)
  │
  └──────(1:1)── employee (user_id)
```

---

# 5. SKEMA DATABASE (TABEL UTAMA)

### employees
- Kunci: `id` (PK), `nik` (unik)
- Identitas: nip, nama, jenis_kelamin, tpt_tgl_lahir, agama, status_perkawinan, pendidikan, alamat, kontak
- Kepegawaian: position (text) + position_id, grade, employment_status, status_pegawai/status_kerja, dept, unit_kerja, cabang, lokasi, shift, latihan langsung_id
- Kontrak: join_date, tanggal_pkwt/tetap/keluar/pensiun, masa_percobaan/kontrak
- Keuangan: bank_name, bank_account, npwp, ptkp_status, potong_zakat, saldo_limit_qardhul, gaji_pokok, seluruh komponen tunj_* / pot_*, tunjangan_jabatan/tetap

### payrolls
`employee_id, periode, total_pendapatan, total_potongan, gaji_bersih, detail_pendapatan (JSON), detail_potongan (JSON), status ENUM(draft,verified,approved,paid), verified_by/at, approved_by/at, paid_by/at, uuid UNIQUE, notes`.
UNIQUE constraint `(employee_id, periode)`, SoftDeletes.

### salary_groups
`employee_id, periode, gaji_pokok, tunj_* (12 komponen), total_bruto, pot_angsuran, pot_pph, pot_bpjs, bpjs_pegawai, total_potongan, take_home_pay, status, verified_by/at, approved_by/at`. UNIQUE `(employee_id, periode)`, SoftDeletes.

### pph21_calculations
Full rincian: `gaji_bruto, pph_lapisan_1..5, total_pph_terutang, pph_perbalan, metode, sumber_data(JSON), version, calculated_by/at, biaya_jabatan(_rutin/_thr), iuran_*`.

### pph21_ter_calculations
`metode, kategori_ter, gaji_bruto, tarif_efektif, pph_ter, total_ter_jan_to_nov, pph_progresif_setahun, pph_desember, total_pph_setahun, biaya_jabatan, iuran_pensiun, penghasilan_netto_setahun, ptkp, pkp`.

### bpjs_calculations
`upah_sebulan, jht_perusahaan, jkk_jkm_perusahaan, jp_perusahaan, jpk_perusahaan, jp_pegawai, jht_pegawai, total_tunjangan, total_iuran`.

### loans
`employee_id, jenis_pinjaman, total_pinjaman, angsuran_perbulan, total_terbayar, tenor, sisa_angsuran, status`, keperluan, saldo_limit.

### thr
`employee_id, periode, jumlah, tanggal_bayar, status (pending/dibayar/dibatalkan), keterangan, created_by, verified_by/at`.
Slip THR tersedia via `GET /thr/{thr}/slip` (tampilan + unduh PDF + cetak).

### monthly_attendances
`employee_id, periode, hadir, sakit, izin, alpha, cuti, jam_lembur + jumlah_* , tunj_per_hari, total_diterima, verified_by`.

### audit_logs
`user_id, action, model_type, model_id, description, old_values(JSON), new_values(JSON), ip_address, user_agent, hash, previous_hash`. Tidak bisa di-delete.

### approval_stages
`approvable_type/id (morphs), user_id, stage(verify/approve/paid), status, security_pin_verified, ip_address, latitude, longitude, notes`.

### settings
key/value. Memuat `company_*`, `max_sessions_per_user`, `geo_fencing_*`, `role_permissions (JSON)`, `landing_page (JSON)`, logo/favicon.

---

## 6. API ENDPOINTS

**Prefix umum:** `/api`. **Public:** `/login`, `/landing-content`, `/settings`, `/payrolls/slip/verify`.

**Authenticated umum:** logout, logout-all, me, sessions, profile, dashboard, pin/status, payrolls/slip/pdf.

**Read (auth + scope-pegawai)** — sejumlah besar `GET` untuk seluruh entitas; dibatasi scope untuk role pegawai.

**Admin write (role: super_administrator, hrd, sdi, accounting, finance, hrd_administrator):** CRUD seluruh master (employees, positions, salary-tiers, grade-refs, salary-groups, pph21, bpjs, thr, attendances, monthly-attendances, incentives, overtimes, productivity-incentives, loans, komponen, benefit, mapping, riwayat, settings bpjs, landing).

**Geo-fence (khusus payroll write):** `PUT/DELETE /payrolls/{id}`, `POST /payrolls/generate`, `/generate-all`, `/publish-all`.

**Slip THR:** `GET /thr/{thr}/slip` (data slip THR utk komponen web `ThrSlipView`; PDF/cetak via jsPDF + window.print).

**Hak Akses Role (Setting System):** `GET /permissions/role-perms?role=...`, `POST /permissions/update` (simpan matriks per role).

**Approval (geo-fence):**
- `POST /approval/verify` → super_admin, dir_utama, dir_ops, dir_bisnis, ka_div, ka_cab, supervisor
- `POST /approval/approve`, `/approval/pay` → super_admin, dir_utama, dir_ops, dir_bisnis
- `POST /pin/setup`, `/change` → super_admin, dir, ka_div, ka_cab

**Superadmin + IT admin:** landing-content/admin, settings/upload, settings PUT.
**Superadmin only:** users, audit-logs, audit-logs/verify-chain.

*(Daftar endpoint menyeluruh ada di lampiran SOP audit versi 1.0.)*

---

## 7. KEAMANAN & AUTENTIKASI

### 7.1 Lapisan Keamanan (4 Layer)
1. **Frontend Routing (Router)** — ProtectedRoute (cek token) + RoleRoute (cek role).
2. **Menu Visibility (usePermission)** — hasMenu()/can() hanya menyembunyikan UI; bukan keamanan.
3. **Backend Middleware → auth:sanctum, role, scope-pegawai, geo-fence.**
4. **Controller Trait → ScopesPegawaiData::denyIfNotOwnData()** — isolasi data pegawai.

### 7.2 Detail Middleware
| Middleware | Alias | Fungsi |
|-----------|-------|--------|
| `CheckRole` | `role` | Tampilkan 403 jika role user tak terdaftar |
| `ScopePegawaiData` | `scope-pegawai` | Merge employee_id untuk role pegawai |
| `GeoFence` | `geo-fence` | Haversine radius 100m dari kantor |
| `AuditLog` | `audit` | Catat POST/PUT/PATCH/DELETE ke audit_logs |

### 7.3 Autentikasi Sanctum
- Token personal access `Bearer`, berlaku 24 jam.
- Pruning token expired saat login.
- Maksimum session per user (setting, default 3).
- Otorisasi PIN (bcrypt) untuk aksi verifikasi/approve/pay.

---

## 8. MODEL OTORITAS & ROLE

### 8.1 Daftar 17 Role
`super_administrator, direktur_utama, direktur_operasional, direktur_bisnis, komisaris, hrd, sdi, accounting, finance, kepala_divisi, kepala_cabang, kepala_kantor_kas, supervisor, auditor_internal, spi, it_administrator, pegawai`

### 8.2 Permission Flags (JSON `role_permissions`)
`canVerify, canApprove, canPay, canManageUsers, canManageSettings, canCrud, canDelete, canPublish, canGenerate, canExport, canPrint` + `menus[]`.

Dapat di-override dari server (`serverPerms` di `usePermission.ts` digabung dengan nilai hardcoded).

### 8.3 Role Levels (untuk isAtLeast)
```
pegawai < kepala_kantor_kas < supervisor < kepala_cabang < kepala_divisi <
hrd < sdi < accounting < finance < auditor_internal < spi < it_administrator <
direktur_operasional < direktur_bisnis < direktur_utama < komisaris < super_administrator
```

### 8.4 Hak Akses Role di Setting System (`/lainnya`)
- **Penyimpanan:** matriks per role di `GET/POST /permissions/*` (JSON `menus[]` + flags `can*`), tidak lagi hanya `settings.role_permissions`.
- **12 role terkurasi** yang dikelola via UI `MANAGED_ROLES`: super_administrator, direktur_utama, direktur_operasional, direktur_bisnis, hrd, sdi, accounting, finance, auditor_internal, spi, it_administrator, pegawai.
- **3 grup menu** `MENU_GROUPS`: *Modul Penggajian*, *Data & Master*, *Sistem* — daftar menu digenerate dari struktur untuk tetap sinkron dengan sidebar.
- Tombol **Pilih Semua / Hapus Semua** per grup untuk efisiensi pengaturan.

---

## 9. ALUR BISNIS PAYROLL

1. Setup master (HRD/SDI): pegawai, grade, posisi, struktur gaji → GradeScaleRef/SalaryTier.
2. Input periodik (Accounting/Finance): SalaryGroups, PPh 21, BPJS, THR.
3. Input operasional (Supervisor//KaDiv): absensi, lembur.
4. Input insentif (Finance/Marketing): insentif deposito, produktivitas, tambahan.
5. Generate payroll (Accounting): mengumpulkan salary_groups + pph21 + bpjs + attendance + overtime + incentives + loan + insentif_tambahan.
6. Approval 3 tahap: Verify → Approve → Pay (dengan PIN + GeoFence).
7. Setelah paid → pegawai unduh PDF slip (QR code UUID).

### Status Workflow
`draft → verified → approved → paid`
- Verify: super_admin, 3 direktur, ka_div, ka_cab, supervisor
- Approve: super_admin, 3 direktur
- Pay: super_admin, 3 direktur

### 9.1 Alur Input Sistematis (Gating Modul)

Sistem memaksa urutan input (*gating*) via `SalaryCompletenessService`:

1. **Semua Gaji (SalaryGroup)** — WAJIB dibuat pertama per periode; tanpa ini modul lain **ditolak 422** ("Pegawai belum terdaftar di menu Semua Gaji periode ...").
2. **Modul input** (urutan bebas, ± 27 controller): PPh 21, BPJS, Absensi+Insentif (bulanan/harian), Detail Lembur, THR, Insentif Deposito, Insentif Tambahan.
3. **Pinjaman** — wajib pegawai sudah/pernah terdaftar *(assertPayrollParticipant)*.
4. **Generate Slip Gaji** (`/payrolls/generate`) — menolak selama modul wajib belum terisi 422; `generate-all` melewati pegawai belum lengkap dan menyebut namanya.
5. **Kelengkapan** — `GET /salary-groups` mengembalikan atribut `kelengkapan` (terisi/disetujui/lengkap/kurang) untuk indikator UI.

#### Modul Wajib vs Opsional
| Kunci | Wajib | Telat-alur |
|-------|-------|-----------|
| `pph21` (PPh21Calculation) | ✅ | — |
| `bpjs` (BpjsCalculation) | ✅ | — |
| `absensi` (MonthlyAttendance **atau** Attendance bulan tsb) | ✅ | — |
| `lembur` (Overtime) | ✅ | — |
| `thr` | ⚠️ bila ada data THR periode tsb | Insentif Tambahan + PPh21 |
| `insentif_deposito` | ⚠️ bila ada incentives | — |
| `pinjaman` | ⚠️ bila ada pinjaman aktif | Angsuran |

### 9.2 Period Lock (Penguncian Periode)

- `PeriodLockService::currentPeriode()` = `YYYY-MM` server timezone.
- `isLocked(periode)` = **true** utk periode **masa lalu** yang memiliki payroll final (`verified`/`approved`/`paid`); periode berjalan/mendatang & periode lampau berstatus draft tetap bisa diproses.
- `guard(periode, modul)` melempar **422** "Periode X terkunci karena data payroll periode tersebut sudah diverifikasi/disetujui/dibayar ...".
- Diterapkan di controller salary-groups, PPh21, BPJS, absensi, lembur, THR, insentif, dan payroll generate.
- **Fase 2 (efektif-per-tanggal per setting) belum diimplementasikan** — tidak ada kolom `effective_date` pada tabel setting.

---

## 10. SISTEM APPROVAL & AUDIT TRAIL

### 10.1 Approval Stage (Model morphs)
`approval_stages` mencatat per tahap menurun: `security_pin_verified`, koordinat GPS, user, status.

### 10.2 Hash Chain (audit_logs)
Setiap log menyimpan `payload` (user, action, model, description, old/new values, ip, user_agent) → `hash = bcrypt(payload)`,`previous_hash = hash log sebelumnya`. `verifyChain()` mengecek `hash_valid` dan `chain_valid` untuk seluruh rantai. Jika ada satu log dimodifikasi, rantai tsb tidak valid.

**Anti-manipulasi:** Pada hook `deleting()` `abort(403)` sehingga log tidak bisa dihapus.

### 10.3 Aksi Tercatat
- Payroll: PAYROLL_GENERATE, PAYROLL_GENERATE_BULK, PAYROLL_UPDATE, PAYROLL_DELETE, PAYROLL_BULK_PAY
- Approval: VERIFY, APPROVE, PAY
- PIN: PIN_SETUP, PIN_CHANGE, PIN_VERIFY/APPROVE/PAY_FAILED
- CRUD umum: CREATE, UPDATE, DELETE (via middleware `audit`)

---

## 11. ARSITEKTUR FRONTEND (REACT WEB)

- Vite SPA, React Router v6 (BrowserRouter), provider Auth + Toast.
- Routing guard: `ProtectedRoute` (cek token) + `RoleRoute` (cek role) di `App.tsx`.
- Auth via `AuthContext` (token localStorage `auth_token`).
- Axios instance di `services/api.ts`: baseURL `/api`, interceptor `Bearer`, respon 401 → logout.
- Permission hook: `usePermission.ts` (hasMenu, can, isAtLeast, ROLE_LABELS, ROLE_LEVELS).

### Modul Halaman Utama
| Route | Page | Fungsi |
|-------|------|--------|
| `/dashboard` | DashboardPage | Ringkasan eksekutif |
| `/gaji` | SalaryPage | Salary groups |
| `/pph21` | PPH21Page | Pajak |
| `/thr` | ThrPage | THR/Bonus |
| `/bpjs` | BpjsPage | BPJS |
| `/produktivitas` | ProductivityPage | Absensi + insentif |
| `/lembur` | OvertimePage | Lembur |
| `/insentif` | IncentivePage | Insentif deposito |
| `/slip-gaji` | PaySlipPage | Slip PDF |
| `/pinjaman` | LoanPage | Pinjaman |
| `/pegawai` | EmployeePage | Data pegawai (16 tab) |
| `/grade-gaji` | GradeGajiPage | Grade & struktur (13 tab, terbesar ~4471 baris) |
| `/audit-log` | AuditLogPage | Audit trail |
| `/lainnya` | MorePage | Setting sistem + Hak Akses Role |
| `/pin-setup` | PinSetupPage | PIN approval |
| `/profil` | ProfilePage | Profil user |
| `/` | LandingPage | Landing (public) |

**Komponen slip THR:** `ThrSlipView.tsx` — card slip + unduh PDF (jsPDF/autotable: QR, watermark, tabel rincian) + `window.print()`. Akses dari tombol **Slip** (ThrPage) dan **Slip THR** (PaySlipPage dashboard & header detail via `thrMap`). Slip gaji reguler tetap memakai Insentif Tambahan + PPh21 utk komponen THR.

**Catalan:** Terdapat 3 halaman orphan (PajakPage, InsentifTambahanPage, SettingPegawaiPage) yang tidak terdaftar di routing.

---

## 12. SETTINGS & KONFIGURASI

### 12.1 Sistem Settings (key/value)
`company_name, company_address, company_phone, company_email, company_website, max_sessions_per_user (3), geo_fencing_enabled, office_latitude, office_longitude, geo_radius_meters (100)`, `favicon, logo, logo_light`.

**Period Lock:** `PeriodLockService` mengunci ulang periode lampau yang sudah memiliki payroll final (verified/approved/paid); periodlock juga mengunci seluruh input & hitung ulang pada periode tersebut (lihat §9.2). Belum ada kolom `effective_date` per setting (Fase 2) — konsistensi periode lampau dijaga lewat period lock.

### 12.2 Settings Modul (dengan approval terpisah)
- `bpjs_settings` — tarif JHT/JKK+JKM/JP/JPK (perusahaan/pegawai, cap).
- `overtime_settings` — divisor & multiplier UU/perusahaan.
- `absensi_insentif_settings` — tunj_per_hari, transport, rate nasabah.
- `insentif_deposito_settings` — rate default/min/max, pembagi/tahun.

Masing-masing punya model `*_setting_approvals` + `*_audit_logs`.

### 12.3 Landing Page (`landing_page` JSON)
`hero, stats, products, services, steps, download,cta,blogs`.

---

## 13. APLIKASI MOBILE (FLUTTER)

- Di direktori `frontend/` (analysis_options.yaml, pubspec.yaml — Flutter).
- Package Flutter, mendukung platform Windows + Android.
- Terpisah dari aplikasi web, bergantung pada API yang sama.

---

## 14. DEPLOYMENT & LINGKUNGAN

| Komponen | Lokasi | Pencatatan |
|----------|--------|-----------|
| Backend | `backend/` | `composer install`, `php artisan serve`, migrate;seeder |
| Frontend Web | `frontend-web` | `npm install`, `npm run dev` (Vite port 3000) |
| Mobile | `frontend` | `flutter build / run` |
| Database | MySQL (XAMPP) | `php artisan migrate --seed` |
| Default accounts | - | superadmin@, hrd@, accounting@, dll — password `password` |

Proxy dev: Vite mengarah `/api` → backend. Pastikan `.env` koneksi database sesuai.

---

## 15. POTENSI KELEMAHAN & REKOMENDASI

| No | Temuan | Rekomendasi |
|----|--------|-------------|
| 1 | `role` disimpan sebagai string pada kolom users, kebanyakan di-setting & seeder | Pertimbangkan relasi role tersentral atau enum ketat + validasi |
| 2 | Beberapa halaman orphan (`PajakPage`, `InsentifTambahanPage`, `SettingPegawaiPage`) | Rapikan: aktifkan atau hapus dari `src/pages` |
| 3 | Admin write route mencatumkan `hrd_administrator` belum konsisten dengan daftar 17 role | Konsistenkan nama role di seluruh layer |
| 4 | approve_pph21 hanya `PUT`/`DELETE` payroll yang geo-fence; sebagian create tidak | Pastikan seluruh aksi sensitif memakai geo-fence |
| 5 | Distinct data semester (soft delete) pada salary_groups & payroll harus di-backup | Aktifkan soft-delete + backup DB terjadwal |
| 6 | `security_pin`, password di-hidden — pastikan tidak pernah log/tampil | Uji pentest autentikasi & authorisasi |
| 7 | Landing content & settings bisa diubah di `PUT /settings` tanpa approval — risiko | Tambahkan approval / akses lebih ketat untuk aksi sensitif |
| 8 | Tidak semua controller memakai `PeriodLockService::guard()` & `SalaryCompletenessService` secara konsisten | Standardisasi pemanggilan gate pada seluruh controller write |
| 9 | Kolom `kelengkapan` (Semua Gaji) & `total_pendapatan`/`gaji_bersih` dihitung ulang di frontend | Pindahkan perhitungan final ke backend agar konsisten |

---

## 16. CATATAN RILIS v1.1

### Alur Sistematis & Gating Kelengkapan
- **Baru:** `backend/app/Services/SalaryCompletenessService.php` — assertSalaryGroup(), assertPayrollParticipant(), check(), build().
- Input modul (PPh21, BPJS, Absensi, Lembur, THR, Insentif Deposito, Insentif Tambahan, Attendance) menolak 422 bila pegawai belum ada di Semua Gaji periode tsb.
- Generate slip menolak 422 selama modul wajib belum lengkap; `generate-all` melewati pegawai belum lengkap & melaporkan.
- `GET /salary-groups` kini menyertakan `modul`, `total_pendapatan`, `total_potongan_net`, `gaji_bersih`, `kelengkapan` (badge SIAP / DISETUJUI / KURANG di UI).
- Kolom & total Semua Gaji dihitung ulang di `SalaryPage.tsx` mengikuti rumus slip gaji.

### Slip THR
- `GET /thr/{thr}/slip` + `ThrSlipView.tsx` (tampilan, PDF jsPDF, print). Tombol di ThrPage & PaySlipPage.
- Slip gaji reguler tidak berubah (THR tetap via Insentif Tambahan + PPh21).

### Hak Akses Role
- Setting System → tab **Hak Akses Role**: 12 role terkurasi × menu (3 grup) + flags; API `/permissions/*`; UI MENU_GROUPS & MANAGED_ROLES di `MorePage.tsx`.

---

*Blueprint ini disusun dari analisis kode sumber aktif sistem penggajian PT BPRS Mitra Agro Usaha.*
*Versi 1.1 — Agustus 2026*