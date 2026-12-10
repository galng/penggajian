# UPDATE LOG SISTEM PENGGAJIAN
## PT BPRS Mitra Agro Usaha

> Changelog berurutan dari terbaru. Setiap entri mencatat versi, tanggal, fitur, dan file yang berubah agar dapat diaudit.
> Dokumen acuan: `BLUEPRINT_SISTEM_PENGGAJIAN.md` dan `SOP_AUDIT_PENGGUNAAN_SISTEM.md`.

---

## v1.1.0 — 2026-08-13 · Alur Sistematis & Gating Kelengkapan Modul

### Fitur
1. **Urutan input dipaksa sistem (gating).** Pegawai WAJIB punya data di menu **Semua Gaji** (SalaryGroup) periode tsb sebelum boleh diinput ke modul lain (PPh21, BPJS, Absensi, Lembur, THR, Insentif Deposito, Insentif Tambahan, Attendance). Dilanggar → HTTP 422 dengan pesan jelas.
2. **Pinjaman** hanya boleh dibuat untuk pegawai yang sudah/pernah terdaftar di Semua Gaji.
3. **Slip Gaji hanya bisa digenerate** saat modul wajib terisi. `generate-all` melewati pegawai belum lengkap dan melaporkan namanya.
4. **Indikator kelengkapan** di Semua Gaji: badge **SIAP** (hijau) / **DISETUJUI** (oranye) / **KURANG** (merah); tooltip menampilkan daftar modul kurang. `GET /salary-groups` kini mengembalikan atribut `kelengkapan`.
5. **Modul wajib:** PPh21, BPJS, Absensi+Insentif, Detail Lembur. **Opsional-relevan:** THR, Insentif Deposito, Pinjaman, dst.

### File berubah
- `backend/app/Services/SalaryCompletenessService.php` *(baru)* — assertSalaryGroup, assertPayrollParticipant, check, build.
- Gate dipasang di: `PPH21Controller`, `BpjsController`, `MonthlyAttendanceController`, `AttendanceController`, `OvertimeController`, `IncentiveController`, `InsentifTambahanController`, `ThrController`, `LoanController`.
- `backend/app/Http/Controllers/Api/PayrollController.php` — guard generate & generateAll.
- `backend/app/Http/Controllers/Api/SalaryGroupController.php` — atribut `kelengkapan` + data modul tiap item.
- `frontend-web/src/pages/SalaryPage.tsx` — badge kelengkapan + pesan ekspor.
- `frontend-web/src/pages/PaySlipPage.tsx` — menampilkan pesan 422 dari backend.

---

## v1.0.3 — 2026-08-13 · Slip THR (Tampilan + PDF + Cetak)

### Fitur
- **Slip THR** terpisah dari slip gaji reguler: menampilkan identitas pegawai, periode, jenis THR, jumlah, status, QR.
- Unduh **PDF** (jsPDF/autotable + QR + watermark) dan **Cetak** (`window.print()`).
- Akses dari menu **THR → tombol Slip** dan menu **Slip Gaji → tombol Slip THR** (dashboard & header detail via `thrMap`).

### File berubah
- `backend/app/Http/Controllers/Api/ThrController.php` — method `slip()`.
- `backend/routes/api.php` — `GET /thr/{thr}/slip` (name `thr.slip`).
- `frontend-web/src/components/ThrSlipView.tsx` *(baru)* — slip card + PDF + print.
- `frontend-web/src/pages/ThrPage.tsx` — tombol Slip per baris.
- `frontend-web/src/pages/PaySlipPage.tsx` — tombol Slip THR + integrasi `thrMap`.

> Desain: slip gaji reguler **tidak berubah** (THR tetap via Insentif Tambahan + PPh21). Slip THR adalah dokumen arsip terpisah.

---

## v1.0.2 — 2026-08-12 · Semua Gaji: Kolom Modul & Hitung Ulang

### Fitur
- Tabel Semua Gaji kini memuat kolom modul: **JML PENDAPATAN**, **POTONGAN (Angsuran/PPh/BPJS)**, **JML POTONGAN**, **JML DITERIMA**.
- Nilai diambil per periode (batch `whereIn`/`keyBy`/`groupBy`) dari PPh21, BPJS, Absensi (bulanan & harian), Lembur, Insentif Produktivitas/Deposito, Insentif Tambahan, Pinjaman.
- **Hitung ulang di frontend** agar hasil selalu mengikuti modul terkini; berlaku untuk tabel, tfoot, export Excel/PDF, dan tampilan mobile.
- Rumus: JML PENDAPATAN = total_bruto + tunj_makan_absensi + transport_absensi + insentif_produktivitas + insentif_deposito + insentif_tambahan + lembur + bonus_makan_lembur; JML POTONGAN = angsuran_qardhul + pph_perbulan + jht_pegawai + jp_pegawai; JML DITERIMA = pendapatan − potongan.

### File berubah
- `backend/app/Http/Controllers/Api/SalaryGroupController.php` — `attachModuleData()`.
- `frontend-web/src/pages/SalaryPage.tsx`.

---

## v1.0.1 — 2026-08-11 · Hak Akses Role di Setting System

### Fitur
- Tab **Hak Akses Role** di Setting System (`/lainnya`, `MorePage.tsx`).
- **12 role terkurasi** dikelola via UI (`MANAGED_ROLES`).
- Menu dikelompokkan **3 grup** (`MENU_GROUPS`): Modul Penggajian / Data & Master / Sistem — daftar digenerate agar sinkron dengan sidebar.
- Tombol **Pilih Semua / Hapus Semua** per grup.
- Simpan ke API `/permissions/update`; baca via `/permissions/role-perms`.

### File berubah
- `frontend-web/src/pages/MorePage.tsx`.
- `backend/app/Http/Controllers/Api/PermissionsController.php` + `routes/api.php`.

---

## v1.0.0 — 2026-08-11 · Period Lock (Fase 1) — Penguncian Periode Lampau

### Fitur
- Service `PeriodLockService`:
  - `currentPeriode()` — `YYYY-MM` server timezone.
  - `isLocked(periode)` — **true** utk periode masa lalu yang sudah punya payroll final (verified/approved/paid); periode berjalan & periode lampau berstatus draft tetap bisa diproses.
  - `guard(periode, modul)` — lempar **422** "Periode X terkunci karena data payroll periode tersebut sudah diverifikasi/disetujui/dibayar ...".
- Diterapkan di: BpjsController (store/update/calculate/calculateAll), PayrollController (generate/generateAll), SalaryGroupController (calculateAll), OvertimeController (store/update), MonthlyAttendanceController, ProductivityIncentiveController, ThrController, dst.
- `generateNextPeriod` tetap diizinkan (tidak menimpa data periode tujuan).

### File berubah
- `backend/app/Services/PeriodLockService.php` *(baru)*.
- Guard period lock pada ±27 controller input/perhitungan.

---

## Backlog — Fase 2 (Belum Diimplementasikan)

- Kolom `effective_date` pada setting (bpjs_settings, overtime_settings, absensi_insentif_settings, pph21_component_mappings, payroll_formulas) + unique per (key, effective_date).
- Penyimpanan setting sebagai **versi baru** (bukan update di tempat) saat approval.
- Pembaca setting aware periode (`loadSettings($periode)`, `calcSetting($periode)`, `AbsensiInsentifSetting::values($periode)`, mapping PPh21 per periode).
- UI frontend untuk memilih/menampilkan effective_date + riwayat versi setting.

---

*Urutan implementasi kini: Period Lock → Hak Akses Role → Semua Gaji modul → Slip THR → Alur Sistematis & gating. Rincian lengkap di BLUEPRINT v1.1 dan SOP v1.2.*