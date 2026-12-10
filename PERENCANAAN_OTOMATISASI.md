# PERENCANAAN PENGEMBANGAN FITUR
## Otomatisasi Operasional Penggajian — Internal & Lokal
### PT BPRS Mitra Agro Usaha

> **Dokumen turunan dari:** "Spesifikasi Detail Pengembangan Fitur — Otomatisasi Operasional Penggajian"
> **Status:** Perencanaan final — telah disesuaikan dengan hasil audit codebase aktual. Belum diimplementasikan.
> **Dokumen acuan:** `BLUEPRINT_SISTEM_PENGGAJIAN.md`, `SOP_AUDIT_PENGGUNAAN_SISTEM.md`, `UPDATE.MD`
>
> Tujuan: menjadi acuan tim backend (Laravel), frontend (React), dan IT Admin sebelum breakdown ke task/ticket per sprint.
> Prinsip utama: **sistem yang berjalan hari ini harus tetap bekerja persis sama besok** — fitur baru hidup di bawah/di sampingnya.

---

## KEPUTUSAN TERKONFIRMASI

| Aspek | Keputusan |
|---|---|
| Dokumen acuan | Disimpan sebagai `PERENCANAAN_OTOMATISASI.md` di root repo |
| Import Massal (Modul 7) | Pola frontend existing (library `xlsx`: parse di browser → preview → commit via API JSON). Tanpa dependensi backend baru |
| Backup Database (Modul 5) | Package `spatie/laravel-backup`, disk lokal/NAS, retensi 30 hari |
| Target server produksi | Belum pasti → dokumentasi deployment dibuat **dua platform**: Windows (Task Scheduler/NSSM) dan Linux (cron/Supervisor) |
| Notifikasi | Laravel Notification (database channel) + SMTP internal, polling 60 detik. WebSocket = Fase 2 |
| Eksekusi | Implementasi dimulai setelah dokumen ini direview & disetujui tim |

---

# DAFTAR ISI

1. Hasil Audit Kondisi Sistem (Spesifikasi vs Realitas Codebase)
2. Prinsip Pengembangan & Dampak ke Fitur Existing
3. Fondasi Bersama (Sprint 0)
4. Modul 1 — Pusat Otomatisasi Periode
5. Modul 2 — Kotak Masuk Approval Terpusat
6. Modul 3 — Notifikasi Internal
7. Modul 4 — Laporan Internal & Rekonsiliasi
8. Modul 5 — Backup & Pemeliharaan Lokal
9. Modul 6 — Otomatisasi Perhitungan & Validasi Data
10. Modul 7 — Input Massal (Bulk Operations)
11. Modul 8 — Monitoring Operasional Internal
12. Perubahan Lintas Sistem (Cross-Cutting Changes)
13. Urutan Pengembangan (Sprint Plan)
14. Risiko & Mitigasi
15. Checklist Regresi Wajib Tiap Sprint
16. Panduan Deployment (Windows & Linux)

---

# 1. HASIL AUDIT KONDISI SISTEM (SPESIFIKASI VS REALITAS CODEBASE)

Audit dilakukan langsung ke source code (`backend/`, `frontend-web/`) pada tanggal penyusunan dokumen ini. Semua penyesuaian desain pada modul-modul berikutnya mengacu pada tabel ini.

| # | Asumsi di Spesifikasi Awal | Kondisi Aktual (terverifikasi) | Penyesuaian Desain |
|---|---|---|---|
| 1 | Scheduler via `app/Console/Kernel.php` | **Laravel 12** — Kernel.php tidak ada. Scheduling via `routes/console.php` atau `bootstrap/app.php` | Jadwal didaftarkan di `routes/console.php` |
| 2 | Server Linux (systemd/Supervisor) | Environment dev **Windows/XAMPP** (`C:\xampp\htdocs\penggajian`); target produksi belum pasti | Panduan deployment dua platform (lihat §16) |
| 3 | Import Excel via `maatwebsite/excel` | Package **tidak terpasang**. Import yang ada (absensi, `ProductivityPage.tsx`) dilakukan **di frontend** dengan library `xlsx` + column-pattern matching | Ikuti pola berjalan: parse di browser → preview → commit JSON. Backend **tetap re-validasi** semua baris (tidak percaya klien) |
| 4 | `PeriodLockService` + tabel period locks | Service ADA (`backend/app/Services/PeriodLockService.php`) tapi **tanpa tabel** — status lock diturunkan dari status payroll (verified/approved/paid). Method: `currentPeriode()`, `isLocked($periode)`, `guard($periode)` | Cukup panggil `PeriodLockService::isLocked()` — tidak perlu tabel baru |
| 5 | Pre-flight butuh method agregat baru | `SalaryCompletenessService` ADA: `check(employeeId, periode)` per pegawai, `build()`, gating dipasang di 9 controller (v1.1.0). Modul wajib: `pph21, bpjs, absensi, lembur`; opsional-relevan: `thr, insentif_deposito, pinjaman` | Tambah 1 method agregat batch `buildReport($periode)` — query per modul, bukan loop per pegawai |
| 6 | Approval tersebar, perlu aggregator | `ApprovalController` SUDAH terpusat: map **10 model type** (`salary_group, pph21, bpjs, attendance, overtime, incentive, payroll, incentive_deposito, insentif_tambahan, loan`), 3 tahap draft→verified→approved→paid, PIN 6-digit (`users.security_pin`), middleware `GeoFence`, sinkronisasi salary_group↔payroll, audit hash-chained | Bulk-* me-loop logika internal controller yang sama; PIN & geo-fence divalidasi sekali per request. Tidak ada jalur approval baru |
| 7 | Infrastruktur notifikasi siap | **Tidak ada sama sekali** — tanpa tabel `notifications`, tanpa `app/Notifications`, mailer default framework | Buat dari nol: migrasi standar Laravel + kelas Notification + SMTP internal |
| 8 | Queue berjalan | Driver `database` terkonfigurasi (default), tabel jobs ADA (migrasi standar), tapi **0 job digunakan**; `PayrollController::generateAll` masih sinkron in-request | Sprint 0: aktifkan worker + mulai dispatch job untuk proses berat |
| 9 | PDF slip via DomPDF backend | ADA: `barryvdh/laravel-dompdf ^3.1` (slip individual backend) + jsPDF/autotable di frontend. Tidak ada `maatwebsite/excel`, tidak ada package spatie | Batch Print: DomPDF + `ZipArchive` (bawaan PHP) dalam queue job |
| 10 | `generate-next-period` di 4 modul | Ada di **5 modul**: `POST /salary-groups/generate-next-period`, `/pph21/...`, `/thr/...`, `/bpjs/...`, `/monthly-attendances/...` | `module_key` enum diperluas: `salary_group \| pph21 \| bpjs \| monthly_attendance \| thr` |
| 11 | Potongan tersimpan di `payrolls.detail_potongan` | Nilai potongan dihitung ulang **di frontend** dari data modul (v1.0.2): `angsuran_qardhul + pph_perbulan + jht_pegawai + jp_pegawai` | Rekonsiliasi dihitung **di backend** dari tabel modul sumber vs field payroll. Verifikasi kolom `payrolls` saat implementasi Sprint 6 |
| 12 | — | Lain-lain: `InsentifTambahanController` ada tapi **belum dirouting** (orphan); audit log **hash-chained** dengan command `VerifyAuditChain` + endpoint `/audit-logs/verify-chain`; hak akses role dikelola via UI (`MorePage.tsx` → `PermissionsController`, endpoint `/permissions/update` & `/permissions/role-perms`); dev server frontend port 3000 proxy → `localhost:8080` | Rapikan orphan saat menyentuh modul terkait. Perubahan skema `audit_logs` wajib dicek ulang terhadap `VerifyAuditChain` |

---

# 2. PRINSIP PENGEMBANGAN & DAMPAK KE FITUR EXISTING

## 2.A Murni Menambah (0 risiko ke fitur lama)

| Item | Sifat |
|---|---|
| Menu & halaman baru: `/otomatisasi`, `/kotak-masuk`, `/notifikasi`, `/laporan-internal`, `/monitoring` | Halaman baru terpisah, entri baru di sidebar `MainLayout.tsx` |
| Tab baru di halaman existing | "Backup & Restore" di `/lainnya` (MorePage), "Formula Perhitungan" di `/grade-gaji`, tab Jadwal/Kesiapan/Riwayat di `/otomatisasi` |
| Backend baru | `AutomationController`, `ApprovalInboxController`, `InternalReportController`, `BackupController`, command scheduler, migrasi tabel baru |
| Tombol Import Excel di Lembur / THR / Insentif Deposito / Pinjaman | Hanya tombol + modal baru; CRUD manual existing tidak disentuh |

## 2.B Menyentuh Kode Lama tapi Aman (baris tambahan di dalam file lama)

| Titik sentuh | Sifat perubahan |
|---|---|
| `routes/api.php`, `App.tsx` (ROUTES/ROUTE_ROLES), `usePermission.ts`, `MENU_GROUPS` di MorePage | Hanya baris tambahan untuk menu/role baru — rute & permission lama tetap utuh |
| `SalaryCompletenessService` | Tambah 1 method `buildReport()` — method `check()`, `build()`, dan gating existing tidak diubah |
| Otomatisasi periode | Command baru memanggil ulang method `generateNextPeriod` existing di 5 controller — logika lama tidak ditulis ulang |
| Bulk approval | Endpoint baru yang me-loop logika internal `ApprovalController@verify/approve/pay` — validasi PIN, geo-fence, urutan status tetap lewat jalur sama |
| Widget `ApprovalStatus.tsx` per halaman | Tetap dipakai seperti sekarang; Kotak Masuk hanyalah tampilan agregator tambahan |

## 2.C Yang Mengubah Perilaku Existing (wajib diketahui & disetujui)

1. **Tombol Generate Slip di `/slip-gaji`** → ditambah gating pre-flight (disabled bila modul belum lengkap). Saat ini guard sudah ada di backend (`SalaryCompletenessService`); penambahan hanya membuat frontend ikut menahan — lebih ketat, bukan mengubah alur.
2. **Pesan validasi form lama** (Modul 6.2) → pesan error NIK/rekening/lembur lebih jelas; rekening ganda jadi *warning* non-blocking. Perilaku simpan tidak berubah.
3. **Data mulai ditulis otomatis oleh sistem** (auto masa kerja, auto-generate terjadwal) → perubahan operasional paling nyata. Mitigasi: default nonaktif, aktivasi eksplisit, skip bila periode locked/manual override, tercatat di audit log bertanda `is_system_generated`.
4. **Skema `audit_logs`** → tambah kolom `is_system_generated`. Karena audit log hash-chained, kolom wajib diverifikasi terhadap command `VerifyAuditChain` sebelum merge (cek wajib Sprint 0).
5. **`GradeGajiPage`** (±4400 baris) → tab formula dibuat sebagai komponen terpisah yang diimpor, bukan mengedit isi tab lama.

## 2.D Jaminan

- Tidak ada menu/fitur lama yang dihapus atau direlokasi — struktur sidebar saat ini tetap.
- Tidak ada migrasi destruktif pada tabel existing — semua `ADD COLUMN` nullable/default aman.
- Parameter baru bersifat opsional & backward-compatible (mis. `unit_kerja` di `generate-all` — tanpa parameter perilaku sama persis).
- Setiap sprint diakhiri uji regresi alur existing (§15).

---

# 3. FONDASI BERSAMA (SPRINT 0)

Prasyarat semua modul. Tidak ada fitur user-facing; murni infrastruktur.

```
F1. Aktifkan Queue Worker
    - Driver 'database' sudah default (config/queue.php), tabel jobs sudah ada.
    - Jalankan php artisan queue:work sebagai service (panduan §16).
    - Verifikasi: job dummy dispatch → processed → failed_jobs kosong.

F2. Aktifkan Laravel Scheduler
    - Definisi jadwal di routes/console.php (Laravel 12).
    - OS menjalankan php artisan schedule:run tiap menit (panduan §16).
    - Verifikasi: schedule:list menampilkan task; heartbeat tercatat.

F3. Migrasi Dasar
    - automation_schedules, automation_run_logs        (Modul 1)
    - notifications (standar Laravel), notification_preferences (Modul 3)
    - batch_export_jobs                                (Modul 4)
    - backup_logs                                      (Modul 5)
    - payroll_anomaly_flags                            (Modul 9/Modul 6)
    - import_batches                                   (Modul 7)
    - Kolom tambahan: salary_groups.is_auto_copied,
      salary_groups.copied_from_periode,
      audit_logs.is_system_generated

F4. Cross-Cutting
    - System user dedicated (is_system_account=true) sebagai aktor job otomatis.
    - Kolom is_system_generated di audit_logs — WAJIB verifikasi
      php artisan audit:verify-chain masih PASS setelah perubahan skema
      (cek payload hashing di App\Models\AuditLog::log dan VerifyAuditChain).
    - usePermission.ts: flag baru canManageAutomation, canRestoreBackup,
      canBulkImport (dipisah dari canCrud karena sensitivitas beda).
    - Sinkronisasi menu baru: ROUTE_ROLES di App.tsx, hasMenu key di
      MainLayout.tsx, MENU_GROUPS di MorePage.tsx agar bisa diedit
      dari UI Hak Akses Role.
    - Middleware SystemHealthCheck (opsional): tolak fitur yang butuh
      queue/scheduler bila service down, pesan jelas alih-alih error 500.
```

---

# 4. MODUL 1 — PUSAT OTOMATISASI PERIODE

**Route frontend:** `/otomatisasi` — halaman baru `AutomationPage.tsx` (pola tab ala `BpjsPage.tsx`)
**Backend:** `AutomationController` *(baru)*, `AutomationService` *(baru)*, command `automation:run-daily`
**Akses:** super_administrator, it_administrator (kelola); accounting, finance (lihat status)

## 4.1 Tujuan Bisnis
Menghilangkan klik manual "Generate Next Period" satu-satu di 5+ menu tiap bulan, tanpa melewati Period Lock dan Gating Kelengkapan (v1.1.0) yang sudah ada.

## 4.2 Penjadwal Periode Otomatis

**Alur kerja:**
1. IT Admin buka `/otomatisasi` → tab **"Jadwal Otomatis"**.
2. Isi konfigurasi per modul: tanggal eksekusi (1–28), jam eksekusi, aktif/nonaktif.
3. Tersimpan di `automation_schedules`.
4. `routes/console.php` mendaftar `php artisan automation:run-daily` harian → command cek jadwal yang match tanggal hari ini.
5. Command memanggil `AutomationService` yang **memanggil ulang** method existing secara terprogram: `SalaryGroupController::generateNextPeriod`, `PPH21Controller::generateNextPeriod`, `BpjsController::generateNextPeriod`, `MonthlyAttendanceController::generateNextPeriod`, `ThrController::generateNextPeriod` — **tidak ada logika generate baru**.
6. Setiap eksekusi mencatat baris `automation_run_logs` (success/failed/partial, jumlah diproses, pesan error).
7. Gagal → notifikasi in-app (Modul 3) ke IT Admin & Super Admin.

**Struktur tabel:**

```
automation_schedules
- id
- module_key (enum: salary_group | pph21 | bpjs | monthly_attendance | thr)
- run_day_of_month (int 1-28)
- run_time (time)
- is_active (boolean, default true)
- last_run_at (timestamp nullable)
- created_by, updated_by

automation_run_logs
- id
- schedule_id (FK nullable jika "Run Now")
- module_key
- periode
- status (success | failed | partial)
- total_processed, total_failed
- error_message (text nullable)
- started_at, finished_at
- triggered_by (nullable — null=otomatis, user_id=manual)
```

**Endpoint API:**
```
GET    /api/automation/schedules
POST   /api/automation/schedules
PUT    /api/automation/schedules/{id}
POST   /api/automation/schedules/{id}/run-now     (manual, tetap tercatat di run_logs)
GET    /api/automation/run-logs?module=&periode=
```

**Kontrol keamanan:**
- Eksekusi otomatis dicatat di `audit_logs` dengan user sistem (§12) + `is_system_generated=true`, sehingga auditor bisa membedakan aksi manusia vs mesin.
- **Selalu melewati** `PeriodLockService::isLocked()` — bila periode tujuan terkunci (job dobel), skip dengan status `failed` + pesan jelas.

## 4.3 Auto Copy Struktur Bulan Lalu
- `generate-next-period` existing sudah menyalin struktur; pengembangan: perluas cakupan copy ke field yang belum ikut + penanda `is_auto_copied=true` dan `copied_from_periode` pada baris baru, supaya Accounting tahu mana yang perlu ditinjau.

```
ALTER TABLE salary_groups ADD COLUMN is_auto_copied BOOLEAN DEFAULT false;
ALTER TABLE salary_groups ADD COLUMN copied_from_periode VARCHAR(7) NULL;
```

## 4.4 Auto-Recalculate saat Grade Berubah (DESAIN HATI-HATI)
1. Observer model `Employee`: field `grade`/`position_id` berubah → event `EmployeeGradeChanged`.
2. Listener cek apakah pegawai punya `salary_groups` periode berjalan (bukan locked).
3. **Perilaku default: hanya kirim notifikasi** "Grade pegawai X berubah, disarankan cek ulang salary group periode berjalan" (Modul 3) — TIDAK menimpa data, kecuali Super Admin mengaktifkan opsi auto-recalculate di setting (dan tetap tidak pernah menimpa field ber-flag `is_manual_override`).
4. Bila recalculate terjadi → audit `SALARY_GROUP_AUTO_RECALC`.

## 4.5 Pre-Flight Check (Laporan Kesiapan Periode)
1. User buka `/otomatisasi` → tab **"Kesiapan Periode"** → pilih bulan/tahun.
2. Backend: method baru `SalaryCompletenessService::buildReport($periode)` — agregasi batch untuk SEMUA pegawai aktif (query per modul dengan `groupBy`, bukan loop per pegawai).
3. Tampilan: ringkas per modul (PPh21, BPJS, Absensi, Lembur + opsional THR/Deposito/Pinjaman) → lengkap vs kurang + drill-down daftar pegawai kurang.
4. Tombol **"Generate Slip Sekarang"** di `/slip-gaji` disabled bila laporan <100% untuk modul wajib.

**Endpoint:**
```
GET /api/automation/preflight-check?periode=2026-08
Response:
{
  "periode": "2026-08",
  "total_pegawai_aktif": 245,
  "modules": {
    "pph21":   { "lengkap": 240, "kurang": 5, "pegawai_kurang": ["..."] },
    "bpjs":    { "lengkap": 245, "kurang": 0 },
    "absensi": { "lengkap": 238, "kurang": 7, "pegawai_kurang": ["..."] },
    "lembur":  { "lengkap": 245, "kurang": 0 },
    "thr":                 { "relevan": 12, "lengkap": 12, "kurang": 0 },
    "insentif_deposito":   { "relevan": 18, "lengkap": 15, "kurang": 3 },
    "pinjaman":            { "relevan": 30, "lengkap": 30, "kurang": 0 }
  },
  "siap_generate": false
}
```

## 4.6 Auto-Generate Terjadwal Slip Gaji
- Sama seperti §4.2, khusus `POST /payrolls/generate-all`.
- **Prasyarat:** pre-flight check 100% modul wajib; sistem menolak bila kurang.
- **Default nonaktif** — wajib diaktifkan eksplisit Super Admin per periode (lapisan pengaman anti generate massal tanpa pengawasan).

## 4.7 Log Eksekusi Job Terjadwal
Tab **"Riwayat Eksekusi"**: Modul, Periode, Mulai/Selesai, Status, Jumlah Diproses, Dipicu Oleh (Sistem/Nama User), Detail Error (expandable). Sumber: `automation_run_logs`.

---

# 5. MODUL 2 — KOTAK MASUK APPROVAL TERPUSAT

**Route frontend:** `/kotak-masuk` — halaman baru `ApprovalInboxPage.tsx`
**Backend:** `ApprovalInboxController` *(baru)*
**Akses:** semua role dengan `canVerify` dan/atau `canApprove`/`canPay`

## 5.1 Tujuan Bisnis
Approval saat ini tersebar di banyak menu (widget `ApprovalStatus.tsx` per halaman + tab approval BPJS/GradeGaji). Approver harus membuka satu-satu menu. Modul ini menyatukan semuanya.

## 5.2 Struktur Data
**Tidak ada tabel baru pada fase awal** — aggregator read-only dari 10 model type sesuai map di `ApprovalController` (`salary_group, pph21, bpjs, attendance, overtime, incentive, payroll, incentive_deposito, insentif_tambahan, loan`).

Query konsep: UNION ALL per model `WHERE status IN ('draft','verified')` sesuai tahap yang relevan dengan role user → urut `created_at ASC` (paling lama menunggu di atas).

Evaluasi performa: bila UNION lambat di volume data nyata, baru tambahkan tabel cache `approval_inbox_cache` yang di-refresh job terjadwal (desain tersimpan di lampiran spesifikasi awal — jangan dibuat sebelum ada bukti perlunya).

## 5.3 Endpoint API
```
GET  /api/approval-inbox                        → list utk role user login + filter
GET  /api/approval-inbox?modul=pph21&periode=2026-08
GET  /api/approval-inbox/count                  → badge counter
POST /api/approval-inbox/bulk-verify            → { items: [{model,id}], security_pin, lat, lng }
POST /api/approval-inbox/bulk-approve          → idem
POST /api/approval-inbox/bulk-pay              → idem
GET  /api/approval-inbox/my-history             → riwayat aksi user sendiri
```

**ATURAN PENTING:** `bulk-*` **me-loop dan memanggil logika inti `ApprovalController@verify/approve/pay`** dalam transaksi database — bukan jalur approval baru. Validasi PIN + geo-fence (`GeoFence` middleware / settings `geo_fencing_enabled`) divalidasi SEKALI per request; seluruh aturan existing (urutan status draft→verified→approved→paid, cek PPh21 approved sebelum pay, sinkronisasi salary_group↔payroll) otomatis tetap berlaku. **Audit log tetap ditulis PER ITEM**, bukan 1 entri gabungan — granularitas audit utuh.

## 5.4 Komponen Frontend
- Tab **"Perlu Aksi Saya"** — dikelompokkan per modul, checkbox multi-select, tombol aksi massal sticky.
- Tab **"Riwayat Aksi Saya"** — read-only, filter tanggal.
- Badge counter di sidebar `MainLayout.tsx` — polling `GET /api/approval-inbox/count` tiap 60 detik / saat pindah halaman.
- Modal PIN + geolokasi **reuse dari `ApprovalStatus.tsx`**, plus ringkasan "Anda akan menyetujui N item sekaligus" sebelum submit.

## 5.5 Skenario Penggunaan
> Kepala Divisi login pagi. Badge sidebar "Kotak Masuk (14)". Ia centang 8 Lembur, klik "Verify Terpilih", masukkan PIN sekali, geo-fence dicek sekali → 8 status berubah `verified` bersamaan, tercatat 8 entri audit terpisah.

---

# 6. MODUL 3 — NOTIFIKASI INTERNAL

**Frontend:** bell icon di header `MainLayout.tsx` + halaman baru `/notifikasi`
**Backend:** Laravel Notification (database channel) + mail SMTP internal — **dibangun dari nol** (audit #7)
**Akses:** semua role (konten per role)

## 6.1 Struktur Data

```
notifications (standar Laravel, morphs notifiable)
- id (uuid), type, notifiable_type/id (User)
- data (JSON: judul, pesan, link, kategori, severity)
- read_at, created_at

notification_preferences (baru, per user)
- user_id
- category (approval_pending | payroll_ready | periode_closing_reminder |
            slip_terbit | job_otomatis_gagal | setting_pending_approval)
- channel_inapp (bool, default true)
- channel_email (bool, default true)
```

## 6.2 Jenis Notifikasi & Trigger

| Kategori | Trigger | Penerima | Channel |
|---|---|---|---|
| `approval_pending` | Job per jam cek item inbox >24 jam belum diaksi | Approver terkait | In-app + Email |
| `payroll_ready` | Pre-flight (§4.5) berubah 100% siap | Accounting, Super Admin | In-app |
| `periode_closing_reminder` | Job H-3 target closing bila masih ada modul kurang | Accounting, Finance | In-app + Email |
| `slip_terbit` | Setelah payroll → paid (`publishAll` existing) | Pegawai pemilik payroll | In-app |
| `job_otomatis_gagal` | `automation_run_logs.status=failed` | IT Admin, Super Admin | In-app + Email |
| `setting_pending_approval` | Pola existing di setting BPJS/Overtime/Absensi/Deposito diperluas ke sini | Role direksi terkait | In-app |

## 6.3 Endpoint API
```
GET    /api/notifications                     → list (paginated, unread first)
POST   /api/notifications/{id}/read
POST   /api/notifications/read-all
GET    /api/notifications/unread-count
GET    /api/notification-preferences
PUT    /api/notification-preferences
```

## 6.4 Email Internal
- `MAIL_MAILER=smtp` → mail server internal kantor (bukan layanan pihak ketiga).
- Template plain HTML sederhana, logo dari `/settings`; berisi ringkasan + link intranet.
- **Tidak ada nominal gaji di badan email** — cukup jumlah item pending + link.

## 6.5 Frontend
- Bell icon dropdown 5 notifikasi terbaru + "Lihat Semua"; polling unread-count tiap 60 detik (WebSocket = Fase 2).
- Halaman `/notifikasi`: list lengkap + filter kategori/status baca.
- Preferensi Notifikasi di Profil; kategori kritikal (`job_otomatis_gagal`) tidak bisa dimatikan untuk IT Admin.

---

# 7. MODUL 4 — LAPORAN INTERNAL & REKONSILIASI

**Route frontend:** `/laporan-internal` — halaman baru `LaporanInternalPage.tsx`
**Backend:** `InternalReportController` *(baru)*
**Akses:** super_administrator, direktur_*, accounting, finance, auditor_internal, spi (view); kepala_divisi/cabang (unit sendiri saja)

## 7.1 Daftar Laporan

| Laporan | Sumber Data | Output |
|---|---|---|
| Rekap Payroll per Periode | `payrolls` + `salary_groups` | Excel (frontend `xlsx` pola existing), PDF ringkasan (DomPDF) |
| Rekap Biaya per Divisi/Cabang | `payrolls` JOIN unit/cabang pegawai | Excel + grafik batang CSS ala `DashboardPage` (tanpa library chart) |
| Perbandingan Periode (MoM/YoY) | agregat payrolls −1 dan −12 bulan | Grafik garis + tabel delta % |
| Rekonsiliasi Modul vs Payroll | §7.2 | Tabel selisih (highlight merah ≠ 0) |
| Pinjaman Outstanding | `loans` status active | Excel, agregat per cabang |
| Cetak Massal Slip (Batch Print) | `payrolls` paid + filter | ZIP PDF async — §7.3 |

## 7.2 Rekonsiliasi Modul vs Payroll (dijalankan BACKEND)

Catatan audit #11: nilai potongan saat ini dihitung frontend dari modul. Rekonsiliasi versi backend:

```
Untuk setiap payroll periode X berstatus final (approved/paid):
  expected_potongan = pph21_calculations.pph_perbulan
                    + bpjs_calculations.(jht_pegawai + jp_pegawai)
                    + loans.angsuran_perbulan (pinjaman aktif)
  actual_potongan   = komponen potongan pada payroll tsb
                      (verifikasi kolom payrolls saat implementasi —
                       samakan definisi dengan rumus v1.0.2 di SalaryPage)

  IF expected != actual → FLAG mismatch, catat delta + employee_id + periode
```

```
reconciliation_results (opsional, histori)
- id, periode, employee_id, payroll_id
- expected_amount, actual_amount, delta
- status (match | mismatch), checked_at
```

```
POST /api/internal-reports/reconciliation/run?periode=2026-08
GET  /api/internal-reports/reconciliation?periode=2026-08
```

## 7.3 Batch Print — Async Job
1. `POST /api/internal-reports/batch-print` {periode, unit_kerja} → dispatch `GenerateBatchSlipJob` (queue database lokal).
2. Job: generate PDF per pegawai (**reuse logic DomPDF slip individual existing**), gabung `ZipArchive`, simpan `storage/app/batch-exports/`.
3. Selesai → notifikasi Modul 3: "Batch print siap diunduh" + link.
4. ZIP auto-hapus 7 hari (job pembersihan terjadwal).

```
batch_export_jobs
- id, requested_by, filter (JSON)
- status (queued | processing | done | failed)
- file_path nullable, created_at, finished_at
```

---

# 8. MODUL 5 — BACKUP & PEMELIHARAAN LOKAL

**Frontend:** tab baru **"Backup & Restore"** di `/lainnya` (MorePage)
**Backend:** `BackupController` *(baru)* + package **`spatie/laravel-backup`** *(KEPUTUSAN TERKONFIRMASI)*
**Akses:** super_administrator, it_administrator (super sensitif — 2 lapis konfirmasi)

## 8.1 Backup Terjadwal
- Disk tujuan: `local` (folder server) atau `nas` (network drive) — `config/backup.php` + `filesystems.php`. Path fisik internal, bukan cloud.
- Jadwal: `routes/console.php` → `backup:run` daily 02.00 (di luar jam operasional).
- Retensi: hapus >30 hari (strategy cleanup bawaan package).
- Catatan Windows/XAMPP: pastikan path `mysqldump.exe` XAMPP terdaftar di config dump package.

```
backup_logs (di luar package, untuk UI)
- id, file_name, file_size_mb, disk (local | nas)
- status (success | failed), error_message nullable, created_at
```

## 8.2 Restore (pengaman berlapis)
1. Daftar file backup (tanggal, ukuran) → klik "Restore".
2. **Konfirmasi Tahap 1:** dialog "Seluruh data saat ini akan DIGANTI dengan backup tanggal X. Tidak bisa dibatalkan."
3. **Konfirmasi Tahap 2:** ketik teks "RESTORE" + PIN approval (reuse mekanisme PIN existing).
4. Sistem membuat **backup darurat** kondisi saat ini sebelum restore (safety net).
5. Restore via Artisan command dari queue (bukan request HTTP langsung).
6. Selesai → invalidate semua sesi (paksa re-login).
7. Audit `DATABASE_RESTORE` — log ini **tidak boleh hilang** saat DB di-restore (disimpan terpisah / replay setelah restore).

## 8.3 Health Check Server
```
GET /api/system/health   (Super Admin / IT Admin only)

{
  "database":   { "status": "ok", "response_time_ms": 12 },
  "storage":    { "used_gb": 45.2, "total_gb": 200, "percent_used": 22.6 },
  "last_backup":{ "date": "...", "status": "success", "size_mb": 340 },
  "queue":      { "pending_jobs": 2, "failed_jobs": 0 },
  "scheduler":  { "last_heartbeat": "..." }
}
```
Tampil sebagai kartu hijau/kuning/merah di Setting System — cukup untuk sekilas cek kesehatan.

## 8.4 Export/Import Seluruh Setting
- `GET /api/settings/export` → gabung `settings`, `bpjs_settings`, `overtime_settings`, `absensi_insentif_settings`, `insentif_deposito_settings`, `payroll_formulas`, dll. → satu JSON terstruktur.
- `POST /api/settings/import` → validasi struktur, preview diff sebelum diterapkan, konfirmasi wajib Super Admin.
- Kegunaan: migrasi server baru / environment staging duplikat.

---

# 9. MODUL 6 — OTOMATISASI PERHITUNGAN & VALIDASI DATA

## 9.1 Rule Builder Formula (Tanpa Koding)
**Frontend:** tab **"Formula Perhitungan"** di `/grade-gaji` — komponen terpisah yang diimpor ke `GradeGajiPage.tsx` (bukan mengedit tab lama, lihat §2.C.5)

- Perluas `payroll_formulas` (tabel existing):
```
ALTER TABLE payroll_formulas ADD COLUMN formula_structure JSON;
-- Contoh:
-- { "type": "sum",
--   "components": [
--     {"source": "gaji_pokok", "multiplier": 1},
--     {"source": "tunj_struktural", "multiplier": 1},
--     {"source": "custom_constant", "value": 50000} ] }
```
- Builder UI form dinamis "Tambah Komponen": hanya field **terdaftar** (gaji_pokok, tunj_*, konstanta) + operator (+, −, ×, %). **Tanpa input formula bebas / eval()** — risiko keamanan.
- Formula baru wajib lolos **mode simulasi** (tab Simulasi Payroll existing) sebelum aktif untuk data real.

## 9.2 Validasi Data Duplikat

| Data | Aturan Baru |
|---|---|
| NIK | Unique existing + pesan jelas: "NIK sudah dipakai oleh: [Nama Pegawai]" |
| No. Rekening | Warning non-blocking bila sama dengan pegawai lain (rekening keluarga sah) — bukan blok keras |
| Lembur ganda | Unique `(employee_id, periode, tanggal)` bila granularitas harian; total jam >12/hari → warning |
| Absensi ganda | Sudah terproteksi struktur bulanan `(employee_id, periode)` |

Implementasi: FormRequest validation di backend. Perilaku simpan tidak berubah (lihat §2.C.2).

## 9.3 Auto-Flag Anomali
Command `php artisan payroll:detect-anomalies` — terjadwal setelah data periode masuk, sebelum generate slip:

```
per komponen (lembur, insentif_deposito, dst.) per pegawai:
  avg, stddev = 6 periode terakhir
  IF nilai > avg + 3σ   → FLAG anomali_tinggi
  IF nilai < avg − 3σ AND avg > 0 → FLAG anomali_rendah
```

```
payroll_anomaly_flags
- id, employee_id, periode, field_name
- current_value, historical_avg, deviation_score
- status (pending_review | reviewed_ok | reviewed_corrected)
- reviewed_by, reviewed_at
```
UI: badge kuning ⚠️ di baris `SalaryPage.tsx` + tooltip "Nilai X% lebih tinggi dari rata-rata 6 bulan". Tombol "Tandai Sudah Dicek" → hilangkan flag (tercatat reviewer).

## 9.4 Auto Update Masa Kerja & Tunjangan
Job bulanan cek `employees.join_date`:
```
masa_kerja_tahun = FLOOR(bulan_sejak_join / 12)
IF berubah dari periode sebelumnya:
  lookup TunjMasakerjaRef (model existing) utk tahun baru
  update tunj_masakerja di salary_groups periode berjalan
    — SKIP bila periode locked (PeriodLockService) ATAU override manual
  audit: "Tunjangan masa kerja [Nama] otomatis diperbarui: tahun ke-X"
```

---

# 10. MODUL 7 — INPUT MASSAL (BULK OPERATIONS)

## 10.1 Import Excel — Pola Seragam *(KEPUTUSAN TERKONFIRMASI: pola frontend existing)*

Mengikuti pola import absensi yang sudah berjalan (`ProductivityPage.tsx` + library `xlsx`):

1. Tombol **"Import Excel"** di modul yang belum punya: Lembur, THR, Insentif Deposito, Pinjaman.
2. Tombol **"Unduh Template"** → digenerate **di browser** via `xlsx` (header sesuai modul + 1 baris contoh + data validation dropdown utk kolom enum seperti jenis_pinjaman).
3. Upload → parse di browser → **preview**: "X baris valid, Y baris error (detail)" → user klik "Konfirmasi Import".
4. Commit: kirim baris valid sebagai JSON ke endpoint bulk — **backend WAJIB re-validasi seluruh baris** (jangan percaya klien), termasuk **gating kelengkapan v1.1.0** (pegawai harus ada di Semua Gaji; pelanggaran → baris masuk daftar error dengan pesan sama seperti input manual).

```
Endpoint pola umum (backend re-validasi + simpan transaksional):
POST /api/{modul}/import-bulk     → body: { rows: [...] } → hasil per-baris

import_batches (audit)
- id, module_key, file_name, total_rows, success_rows, failed_rows,
- imported_by, created_at
```

## 10.2 Bulk Edit Inline
1. Mode **"Edit Massal"** di Semua Gaji (`SalaryPage.tsx`) / Grade Gaji: filter (mis. Grade=B2) → centang pegawai / "Pilih Semua Hasil Filter".
2. Panel: pilih field (mis. tunj_insentif) + aksi: **Set Nilai Tetap / Tambah Nominal / Tambah Persentase**.
3. Preview dampak sebelum→sesudah semua pegawai terpilih → "Terapkan".
4. Audit log **per baris** (bukan gabungan) agar telusur per pegawai.

## 10.3 Bulk Generate Slip per Divisi/Cabang
Perluasan backward-compatible dari endpoint existing:
```
POST /api/payrolls/generate-all
Body: { periode: "2026-08", unit_kerja: "Cabang Bandar Lampung" }  // filter OPSIONAL
```
Tanpa `unit_kerja` → perilaku sama persis seperti sekarang. Berguna untuk cabang yang closing lebih dulu.

---

# 11. MODUL 8 — MONITORING OPERASIONAL INTERNAL

**Route frontend:** `/monitoring` — halaman baru
**Akses:** super_administrator, it_administrator, accounting, finance

| Widget | Sumber | Catatan |
|---|---|---|
| Progress Periode Real-Time | data pre-flight (§4.5), tampilan ringkas visual | reuse pola kartu/grafik CSS `DashboardPage` |
| Antrian Proses Latar Belakang | `automation_run_logs` + `batch_export_jobs` gabungan | warna: hijau selesai / kuning berjalan / merah gagal |
| Log Error Ringkas | channel log khusus `storage/logs/critical.log` (level error/critical saja) | `GET /api/system/error-logs?limit=50`; **tanpa stack trace di UI** — hanya waktu/modul/pesan singkat + "Unduh log lengkap" untuk IT Admin |
| Statistik Pemakaian (opsional) | `page_visit_logs` + middleware sampling | menu tersering & jam sibuk → dasar penjadwalan job berat |

---

# 12. PERUBAHAN LINTAS SISTEM (CROSS-CUTTING CHANGES)

| Perubahan | Alasan | Risiko & Catatan |
|---|---|---|
| Kolom `is_system_generated` di `audit_logs` | Bedakan aksi otomatis vs manual untuk auditor | **WAJIB verifikasi `VerifyAuditChain` tetap PASS** setelah skema berubah (hash chain!) |
| System user dedicated (`is_system_account`) | `user_id` default saat job otomatis mengubah data, FK audit tetap valid | Buat seeder; larang login normal |
| Perluas `usePermission.ts` | Flag `canManageAutomation`, `canRestoreBackup`, `canBulkImport` | Sinkron juga `ROUTE_ROLES`, `hasMenu`, `MENU_GROUPS` (MorePage) |
| Middleware `SystemHealthCheck` (opsional) | Tolak fitur butuh queue/scheduler bila service down dengan pesan jelas | Alih-alih error 500 |
| Setup Queue Worker sebagai service OS | Semua job async butuh worker jalan terus | Panduan §16 (dua platform) |
| Rapikan `InsentifTambahanController` (orphan — belum dirouting) | Konsistensi; modul ini termasuk 10 tipe approvable | Putuskan routing resmi saat menyentuh area terkait |

---

# 13. URUTAN PENGEMBANGAN (SPRINT PLAN)

| Sprint | Fokus | Deliverable Utama |
|---|---|---|
| **0 (fondasi)** | Queue worker + scheduler (§16), migrasi dasar (F3), system user + kolom audit + permissions (F4) | Infrastruktur siap; `audit:verify-chain` PASS |
| **1** | Modul 1 §4.2: scheduler + run logs + command `automation:run-daily` | `/otomatisasi` tab Jadwal & Riwayat |
| **2** | Modul 1 §4.4–4.6: Pre-Flight Check (`buildReport`) + gating tombol Generate Slip + auto-generate terjadwal (default OFF) | Tab Kesiapan Periode |
| **3** | Modul 2: Kotak Masuk Approval + bulk action + badge | `/kotak-masuk` |
| **4** | Modul 3: Notifikasi in-app + email, wiring event Sprint 1–3 | Bell icon + `/notifikasi` |
| **5** | Modul 5: Backup terjadwal + Health Check *(dinaikkan urutan — jaring pengaman sebelum otomatisasi makin banyak mengubah data)* | Tab Backup `/lainnya` |
| **6** | Modul 4: Rekonsiliasi + laporan dasar + batch print async | `/laporan-internal` |
| **7** | Modul 7.1: Import seragam Lembur/THR/Deposito/Pinjaman | Tombol Import 4 modul |
| **8** | Modul 7.2–7.3: Bulk edit inline + generate per unit | Panel Edit Massal |
| **9** | Modul 8: Monitoring (progress, antrian, log error) | `/monitoring` |
| **10** | Modul 6.3–6.4: Anomali + auto masa kerja + Modul 5.2 Restore (paling sensitif, setelah fondasi stabil) | Badge anomali + Restore |
| **11 (ops.)** | Modul 6.1: Rule Builder Formula tanpa koding | Tab Formula `/grade-gaji` |

---

# 14. RISIKO & MITIGASI

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Hash chain audit rusak setelah tambah kolom | Integritas audit dipertanyakan auditor | Uji `VerifyAuditChain` sebelum & sesudah merge Sprint 0; update payload hashing jika kolom ikut di-hash |
| Job otomatis menimpa data manual | Kerugian data Accounting | Default hanya notifikasi; auto-act opt-in; hormati `is_manual_override` & period lock; semua tercatat audit |
| Generate massal tak terkontrol | Payroll terbit prematur | Pre-flight gate + auto-generate default OFF + aktivasi eksplisit per periode |
| Queue worker mati tanpa sadar | Job menumpuk, fitur async berhenti | Heartbeat scheduler di health check; badge failed_jobs; notifikasi gagal |
| Restore kehilangan log audit | Jejak audit putus | Backup darurat pra-restore + simpan/replay `DATABASE_RESTORE` di luar dump |
| File besar import mengganggu | Browser lag / timeout | Parsing chunked di frontend; limit baris per commit; re-validasi server |
| `GradeGajiPage` besar rawan regresi | Fitur grade rusak | Tab formula komponen terpisah; uji regresi tab existing |

---

# 15. CHECKLIST REGRESI WAJIB TIAP SPRINT

Setiap sprint diakhiri uji manual berikut (alur existing HARUS tetap normal):

- [ ] Login semua role; sidebar & menu existing tampil sama
- [ ] Input manual 1 pegawai end-to-end: Semua Gaji → PPh21 → BPJS → Absensi → Lembur → generate slip
- [ ] Gating kelengkapan v1.1.0 masih menolak modul tanpa Semua Gaji (HTTP 422)
- [ ] Approval PIN + geo-fence single-item masih jalan (verify → approve → pay)
- [ ] `publishAll` tetap menolak bila PPh21 belum approved
- [ ] Period Lock: edit data periode final masih ditolak 422
- [ ] `generate-next-period` manual di 5 modul masih jalan
- [ ] Export Excel/PDF per halaman masih normal
- [ ] `php artisan audit:verify-chain` → PASS
- [ ] Slip PDF (individual) + Slip THR + QR verify masih normal

---

# 16. PANDUAN DEPLOYMENT (WINDOWS & LINUX)

Target produksi belum pasti → kedua panduan dibuat. Prinsip sama: **scheduler** perlu `schedule:run` tiap menit, **queue worker** perlu proses persisten.

## 16.1 Windows (XAMPP — sesuai environment dev saat ini)

**Scheduler — Task Scheduler:**
```
Action: Start a program
Program : C:\xampp\php\php.exe
Arguments: artisan schedule:run
Start in : C:\xampp\htdocs\penggajian\backend
Trigger  : Repeat every 1 minute, indefinitely
```

**Queue Worker — opsi (a) NSSM (disarankan):**
```
nssm install PayrollQueue "C:\xampp\php\php.exe" "artisan queue:work --sleep=3 --tries=3"
nssm set PayrollQueue AppDirectory C:\xampp\htdocs\penggajian\backend
nssm set PayrollQueue AppStdout C:\xampp\htdocs\penggajian\backend\storage\logs\queue-out.log
nssm set PayrollQueue AppStderr C:\xampp\htdocs\penggajian\backend\storage\logs\queue-err.log
nssm start PayrollQueue
```
**opsi (b) Task Scheduler:** task "queue:restart" harian + task `queue:work --stop-when-empty` tiap menit (mode drain, lebih sederhana tapi latensi ±1 menit).

**Backup:** set path mysqldump di `config/backup.php`, mis. `"dump_binary_path" => "C:\\xampp\\mysql\\bin"`.

## 16.2 Linux

**Scheduler — cron:**
```
* * * * * cd /var/www/penggajian/backend && php artisan schedule:run >> /dev/null 2>&1
```

**Queue Worker — Supervisor:**
```ini
[program:payroll-worker]
command=php /var/www/penggajian/backend/artisan queue:work --sleep=3 --tries=3
autostart=true
autorestart=true
user=www-data
stdout_logfile=/var/www/penggajian/backend/storage/logs/worker.log
```

## 16.3 Checklist Pasca-Deploy (kedua platform)
- [ ] `php artisan schedule:list` menampilkan semua task
- [ ] `php artisan queue:work --once` sukses memproses job dummy
- [ ] Health check `/api/system/health` semua hijau
- [ ] Backup pertama sukses + file muncul di disk tujuan
- [ ] `.env` produksi: `QUEUE_CONNECTION=database`, SMTP internal terisi, geo-fence settings sesuai kantor

---

*Dokumen ini adalah rencana teknis-fungsional yang telah diverifikasi terhadap codebase aktual. Review bersama tim backend (Laravel), frontend (React), dan IT Admin sebelum breakdown ke task/ticket per sprint. Implementasi dimulai dari Sprint 0.*
