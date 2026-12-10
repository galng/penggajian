# TAHAPAN EKSEKUSI — Urutan Kerja Prioritas
## Otomatisasi Operasional Penggajian — PT BPRS Mitra Agro Usaha

> Acuan teknis: `PERENCANAAN_OTOMATISASI.md`. Dokumen ini menjawab satu pertanyaan: **mulai dari mana, dalam urutan apa, dan apa yang TIDAK boleh didahului.**
> Centang `[x]` saat selesai. Catat tanggal penyelesaian mengikuti gaya `UPDATE.MD`.

---

## ATURAN URUTAN (BACA DULU)

1. **Jangan sentuh fitur otomatis apa pun sebelum Tahap 1 (backup darurat) dan Tahap 2 (fondasi) selesai.**
   Begitu sistem mulai menulis data secara otomatis, risiko butuh rollback meningkat → jaring pengaman harus siap duluan.
2. **Fitur paling sensitif paling akhir**: Restore DB, anomaly detection, auto-recalculate — baru setelah semua fondasi stabil (Tahap ≥ 9).
3. **Satu tahap = satu merge ke main setelah lolos Checklist Regresi (§15 Perencanaan).**
4. Setiap tahap diakhiri commit + entri `UPDATE.MD` versi minor.

---

# TAHAP 0 — PERSIAPAN (hari ini, sebelum kode apa pun)

- [ ] **Backup database manual saat ini** (`mysqldump` via XAMPP / export phpMyAdmin) — simpan di luar folder proyek
- [ ] Pastikan `git status` bersih; buat tag baseline: `git tag v1.1.0-baseline`
- [ ] Review dokumen `PERENCANAAN_OTOMATISASI.md` oleh tim (backend, frontend, IT Admin)
- [ ] Sepakati penamaan branch: `feature/sprint-0-fondasi`, `feature/m1-scheduler`, dst.

> Estimasi: ½ hari. Output: kondisi aman untuk bereksperimen.

---

# TAHAP 1 — BACKUP DARURAT MANUAL (jaring pengaman pertama)

> Sengaja didahulukan sebelum queue/scheduler: proteksi minimal HARUS ada sebelum ada proses latar belakang.

- [ ] Buat artisan command sederhana `backup:quick` (mysqldump XAMPP → `storage/app/backups/`)
- [ ] Uji: jalankan manual → file .sql muncul → coba import ulang ke DB kosong → data utuh
- [ ] Dokumentasikan prosedur restore manual 5 langkah di README backend

> Ini BUKAN pengganti Modul 5 (spatie/laravel-backup di Tahap 6) — hanya jaring pengaman sementara agar Tahap 2–5 aman dikerjakan.

---

# TAHAP 2 — FONDASI / SPRINT 0 (prasyarat semua modul)

Lakukan berurutan a → f. **Stop jika ada yang gagal — jalan terus tanpa fondasi = hutang teknis.**

### a. Aktifkan Queue Worker
- [ ] Verifikasi `config/queue.php` default `database`, tabel `jobs` ada
- [ Buat job uji `TestQueueJob` (dummy log) → dispatch via tinker → pastikan terproses
- [ ] Setup worker persisten: NSSM service `PayrollQueue` (Windows) — panduan §16.1 Perencanaan
- [ ] Catat cara start/stop/restart worker untuk IT Admin

### b. Aktifkan Scheduler
- [ ] Daftarkan job uji di `routes/console.php` (mis. command heartbeat harian)
- [ ] Setup Windows Task Scheduler: `php artisan schedule:run` tiap menit
- [ ] Verifikasi `schedule:list` + heartbeat masuk log

### c. Migrasi tabel dasar
- [ ] `automation_schedules`, `automation_run_logs`
- [ ] `notifications` (standar Laravel), `notification_preferences`
- [ ] Kolom: `salary_groups.is_auto_copied`, `salary_groups.copied_from_periode`

### d. System user + audit
- [ ] Seeder user sistem dedicated (`is_system_account=true`, tidak bisa login)
- [ ] Migrasi `audit_logs.is_system_generated`
- [ ] **WAJIB:** `php artisan audit:verify-chain` PASS sebelum & sesudah migrasi — bila FAIL, perbaiki payload hashing `AuditLog::log()`/`VerifyAuditChain` sampai PASS

### e. Permission & menu infrastruktur (frontend)
- [ ] `usePermission.ts`: flag `canManageAutomation`, `canRestoreBackup`, `canBulkImport`
- [ ] Sinkron `ROUTE_ROLES` (App.tsx), key `hasMenu` (MainLayout.tsx), `MENU_GROUPS` (MorePage.tsx)

### f. Regression gate Tahap 2
- [ ] Jalankan Checklist Regresi §15 Perencanaan → SEMUA lolos → merge

> Estimasi: 3–4 hari kerja. Output: infrastruktur hidup, audit tetap utuh.

---

# TAHAP 3 — MODUL 1a: PENJADWAL PERIODE (fitur pertama yang terlihat)

- [ ] `AutomationService` — wrapper memanggil method existing `generateNextPeriod` 5 controller (salary_group, pph21, bpjs, monthly_attendance, thr)
- [ ] Command `automation:run-daily` + daftar di `routes/console.php`
- [ ] Guard wajib: skip bila `PeriodLockService::isLocked(periode_tujuan)` → status `failed` + pesan
- [ ] API: `GET/POST/PUT /api/automation/schedules`, `POST .../run-now`, `GET .../run-logs`
- [ ] Halaman `/otomatisasi` tab **Jadwal Otomatis** + tab **Riwayat Eksekusi**
- [ ] Audit aksi otomatis bertanda `is_system_generated=true`, aktor = user sistem
- [ ] Uji: set jadwal "Run Now" → baris run_log tercipta → generate-next-period benar-benar jalan → regression gate → merge

> Nilai bisnis pertama yang dirasakan user: tidak klik manual lagi tiap bulan.

---

# TAHAP 4 — MODUL 1b: PRE-FLIGHT CHECK

- [ ] Method `SalaryCompletenessService::buildReport($periode)` (agregat batch, query per modul)
- [ ] Endpoint `GET /api/automation/preflight-check?periode=`
- [ ] Frontend tab **Kesiapan Periode**: ringkasan per modul + drill-down pegawai kurang
- [ ] Gating tombol Generate Slip di `PaySlipPage.tsx` (disabled bila modul wajib kurang) — konfirmasi dulu dengan Accounting bahwa perilaku lebih-ketat ini disetujui
- [ ] Auto-generate terjadwal slip: **default OFF**, aktivasi eksplisit Super Admin, prasyarat pre-flight 100%
- [ ] Regression gate → merge

---

# TAHAP 5 — MODUL 2: KOTAK MASUK APPROVAL

- [ ] `ApprovalInboxController`: UNION read-only 10 model type sesuai map `ApprovalController`
- [ ] Endpoint list/count/my-history
- [ ] `bulk-verify/approve/pay`: PIN + geo-fence validasi SEKALI, loop logika inti existing, transaksi DB, **audit per item**
- [ ] Halaman `/kotak-masuk`: tab Perlu Aksi Saya + Riwayat Aksi Saya; reuse modal PIN/geolokasi `ApprovalStatus.tsx`
- [ ] Badge counter sidebar `MainLayout.tsx` (polling 60 detik)
- [ ] Uji negatif penting: pay ditolak bila PPh21 belum approved; verify ditolak bila status bukan draft; geo-fence di luar radius ditolak
- [ ] Regression gate → merge

---

# TAHAP 6 — MODUL 5a: BACKUP TERJADWAL (spatie/laravel-backup)

- [ ] `composer require spatie/laravel-backup`; config disk lokal (+NAS bila tersedia)
- [ ] Path mysqldump XAMPP di config dump; jadwal harian 02.00; retensi 30 hari
- [ ] Tabel `backup_logs` + pencatatan sukses/gagal
- [ ] Tab **Backup & Restore** di `/lainnya`: daftar file, ukuran, status
- [ ] Health check `GET /api/system/health` + kartu status di Setting System
- [ ] Gagal backup → notifikasi ke IT Admin *(butuh Modul 3 — bila belum, cukup tampil di health check dulu)*
- [ ] Regression gate → merge

---

# TAHAP 7 — MODUL 3: NOTIFIKASI INTERNAL

- [ ] Kelas Notification: `ApprovalPending`, `PayrollReady`, `PeriodeClosingReminder`, `SlipTerbit`, `JobOtomatisGagal`
- [ ] Wiring event: gagal run-log (Tahap 3), payroll_ready (Tahap 4), item inbox >24 jam, payroll→paid
- [ ] SMTP internal `.env` + template email tanpa nominal gaji
- [ ] Bell icon dropdown header + halaman `/notifikasi` + preferensi di Profil
- [ ] Kategori kritikal `job_otomatis_gagal` tidak bisa dimatikan utk IT Admin
- [ ] Regression gate → merge

---

# TAHAP 8 — MODUL 4: LAPORAN INTERNAL & REKONSILIASI

- [ ] Rekonsiliasi backend (verifikasi kolom `payrolls` vs rumus potongan v1.0.2) + tabel `reconciliation_results`
- [ ] Laporan dasar: rekap payroll periode, biaya per divisi/cabang, MoM/YoY, pinjaman outstanding
- [ ] Batch print async: `GenerateBatchSlipJob` → DomPDF → ZipArchive → `batch_export_jobs` → notifikasi unduh → purge 7 hari
- [ ] Halaman `/laporan-internal`
- [ ] Regression gate → merge

---

# TAHAP 9 — MODUL 7: IMPORT MASSAL & BULK EDIT

- [ ] Pola frontend `xlsx` seragam: Unduh Template (browser) → Upload-parse → Preview valid/error → Commit JSON
- [ ] Backend re-validasi penuh + gating kelengkapan v1.1.0 + tabel `import_batches`
- [ ] Terapkan ke: Lembur → THR → Insentif Deposito → Pinjaman (satu per satu, uji tiap modul)
- [ ] Bulk Edit Inline Semua Gaji (set/tambah nominal/persen + preview dampak + audit per baris)
- [ ] Parameter opsional `unit_kerja` di `generate-all`
- [ ] Regression gate → merge

---

# TAHAP 10 — MODUL 8: MONITORING

- [ ] `/monitoring`: progress periode (reuse pre-flight), gabungan run_logs + batch_export_jobs, log error ringkas
- [ ] Middleware `SystemHealthCheck` (opsional)
- [ ] Statistik pemakaian (opsional — boleh ditunda)
- [ ] Regression gate → merge

---

# TAHAP 11 — FITUR PALING SENSITIF (paling akhir)

- [ ] Modul 6.4: Auto update masa kerja (job bulanan, skip locked/manual override, audit)
- [ ] Modul 6.3: Anomaly detection `payroll:detect-anomalies` + badge ⚠️ SalaryPage + alur review
- [ ] Modul 5b: **RESTORE DATABASE** (2 konfirmasi + PIN + backup darurat pra-restore + invalidate sesi + audit `DATABASE_RESTORE` anti-hilang)
- [ ] Regression gate → merge

---

# TAHAP 12 (OPSIONAL) — MODUL 6.1: FORMULA BUILDER

- [ ] Struktur `formula_structure JSON` di `payroll_formulas`
- [ ] Komponen builder terpisah diimpor ke `GradeGajiPage.tsx` (tanpa edit tab lama)
- [ ] Wajib simulasi sebelum aktivasi
- [ ] Regression gate khusus GradeGajiPage (semua tab existing) → merge

---

## RINGKASAN URUTAN (cheat sheet)

```
0. Persiapan & backup manual          ← HARI INI
1. Backup darurat manual (command)    ← jaring pengaman minimum
2. Fondasi: queue + scheduler + migrasi + audit-chain PASS
3. Scheduler periode (Modul 1a)       ← nilai bisnis pertama
4. Pre-flight check (Modul 1b)
5. Kotak Masuk Approval (Modul 2)
6. Backup terjadwal (Modul 5a)
7. Notifikasi (Modul 3)
8. Laporan & Rekonsiliasi (Modul 4)
9. Import massal & bulk edit (Modul 7)
10. Monitoring (Modul 8)
11. Sensitif: masa kerja + anomali + RESTORE (Modul 6.3-6.4, 5b)
12. Formula Builder (Modul 6.1, opsional)
```

**Prinsip:** amankan dulu → nyalakan mesin → otomatisasi yang terlihat → pengaman permanen → komunikasi → pelaporan → input massal → pemantauan → yang paling berisiko terakhir.
