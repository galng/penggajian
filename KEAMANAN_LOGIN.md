# DOKUMEN KEAMANAN AUTENTIKASI & LOGIN

## SISTEM OFFLINE / LAN ONLY — HARDENED EDITION 2026

### Sistem Penggajian — PT BPRS Mitra Agro Usaha

| Atribut | Keterangan |
|---------|------------|
| **Versi** | `4.0` — 28 Agustus 2026 |
| **Mode** | `STRICT LAN / OFFLINE ONLY` |
| **Status** | Rancangan Keamanan Produksi |
| **Platform** | Laravel 12 + React + MySQL/SQLite + Windows Server/XAMPP |
| **Akses** | HANYA Jaringan Lokal / LAN |
| **Internet** | TIDAK DIPERLUKAN |
| **Menggantikan** | `v3.0` Internet-Oriented — dinyatakan TIDAK BERLAKU |

> **Prinsip 2026:** _ZERO TRUST DI DALAM LAN._ LAN ≠ otomatis terpercaya. Setiap request tetap diperiksa: Network + Identity + Session + Role + Permission + Audit.

---

## DAFTAR ISI

1. [Keputusan Arsitektur](#1-keputusan-arsitektur)
2. [Perubahan Besar dari Versi Online](#2-perubahan-besar-dari-versi-online)
3. [Arsitektur Keamanan LAN](#3-arsitektur-keamanan-lan)
4. [Topologi Jaringan yang Direkomendasikan](#4-topologi-jaringan-yang-direkomendasikan)
5. [Server Login](#5-server-login)
6. [Tidak Menggunakan Cloudflare](#6-tidak-menggunakan-cloudflare)
7. [Login Authentication](#7-login-authentication)
8. [Password Policy](#8-password-policy)
9. [Password Breach Check — Offline](#9-password-breach-check--offline)
10. [Password Hashing](#10-password-hashing)
11. [Two Factor Authentication](#11-two-factor-authentication)
12. [Recovery Code](#12-recovery-code)
13. [Captcha Offline](#13-captcha-offline)
14. [Brute Force Protection](#14-brute-force-protection)
15. [Penting — Jangan Membuat Lockout Menjadi DoS](#15-penting--jangan-membuat-lockout-menjadi-dos)
16. [Session Management](#16-session-management)
17. [Idle Timeout](#17-idle-timeout)
18. [Absolute Session Timeout](#18-absolute-session-timeout)
19. [Session Cookie](#19-session-cookie)
20. [Mengapa LocalStorage Dilarang](#20-mengapa-localstorage-dilarang)
21. [Token](#21-token)
22. [Device Binding](#22-device-binding)
23. [Subnet Restriction](#23-subnet-restriction)
24. [Windows Firewall](#24-windows-firewall)
25. [MySQL](#25-mysql)
26. [Public Internet Access](#26-public-internet-access)
27. [Frontend Offline](#27-frontend-offline)
28. [Google Font](#28-google-font)
29. [HTTPS Internal](#29-https-internal)
30. [HSTS](#30-hsts)
31. [Security Headers](#31-security-headers)
32. [HPKP](#32-hpkp)
33. [CORS](#33-cors)
34. [Audit Login](#34-audit-login)
35. [Data Audit](#35-data-audit)
36. [Hash Chain](#36-hash-chain)
37. [Audit Storage](#37-audit-storage)
38. [Alert Tanpa Internet](#38-alert-tanpa-internet)
39. [Alert ke IT Admin](#39-alert-ke-it-admin)
40. [Login Flow Final](#40-login-flow-final)
41. [Login Endpoint](#41-login-endpoint)
42. [MFA Flow](#42-mfa-flow)
43. [Endpoint Authentication](#43-endpoint-authentication)
44. [Role Security](#44-role-security)
45. [User Active Status](#45-user-active-status)
46. [Password Change](#46-password-change)
47. [Admin User Management](#47-admin-user-management)
48. [Default Account](#48-default-account)
49. [Development Mode](#49-development-mode)
50. [.ENV Production](#50-env-production)
51. [Database Security](#51-database-security)
52. [PHP Security](#52-php-security)
53. [File Security](#53-file-security)
54. [API Security](#54-api-security)
55. [Security Middleware](#55-security-middleware)
56. [Middleware Execution](#56-middleware-execution)
57. [IP Allowlist](#57-ip-allowlist)
58. [Device Registration](#58-device-registration)
59. [Security Dashboard](#59-security-dashboard)
60. [Monitoring](#60-monitoring)
61. [Deteksi Anomali](#61-deteksi-anomali)
62. [Incident Response](#62-incident-response)
63. [Logout](#63-logout)
64. [Security PIN](#64-security-pin)
65. [Pemisahan Login dan Approval](#65-pemisahan-login-dan-approval)
66. [WebAuthn / Passkey](#66-webauthn--passkey)
67. [Fitur yang Dihapus dari Versi Internet](#67-fitur-yang-dihapus-dari-versi-internet)
68. [Fitur yang Tetap Digunakan](#68-fitur-yang-tetap-digunakan)
69. [Struktur Database](#69-struktur-database)
70. [File Structure — Backend](#70-file-structure--backend)
71. [Frontend](#71-frontend)
72. [AuthContext](#72-authcontext)
73. [CSRF](#73-csrf)
74. [CORS untuk LAN](#74-cors-untuk-lan)
75. [Rate Limit API](#75-rate-limit-api)
76. [Password History](#76-password-history)
77. [Force Password Change](#77-force-password-change)
78. [Akun Nonaktif](#78-akun-nonaktif)
79. [Session Revoke](#79-session-revoke)
80. [Regresi Authentication](#80-regresi-authentication)
81. [Test Khusus Offline](#81-test-khusus-offline)
82. [Test CDN](#82-test-cdn)
83. [Test DNS](#83-test-dns)
84. [Test Internet Exposure](#84-test-internet-exposure)
85. [Windows Firewall Checklist](#85-windows-firewall-checklist)
86. [MikroTik Checklist](#86-mikrotik-checklist)
87. [Produksi](#87-produksi)
88. [Backup Authentication](#88-backup-authentication)
89. [Backup Database](#89-backup-database)
90. [SOP Pengguna](#90-sop-pengguna)
91. [SOP IT Admin](#91-sop-it-admin)
92. [User Account Lifecycle](#92-user-account-lifecycle)
93. [Security Level](#93-security-level)
94. [Prioritas Implementasi](#94-prioritas-implementasi)
95. [Checklist Final Produksi](#95-checklist-final-produksi)
96. [Acceptance Test](#96-acceptance-test)
97. [Konsep Keamanan Final](#97-konsep-keamanan-final)
98. [Arsitektur Final 2026](#98-arsitektur-final-2026)
99. [Kesimpulan](#99-kesimpulan)

---

## 1. KEPUTUSAN ARSITEKTUR

### 1.1 Prinsip Utama

Sistem login ini **BUKAN sistem online/internet**. Sistem hanya boleh diakses dari jaringan internal kantor.

```text
INTERNET
   X
   |
   | TIDAK DIGUNAKAN
   |
+-----------------------------+
|      JARINGAN INTERNAL      |
|       192.168.2.0/24        |
+-----------------------------+
       |
       +--------------------+
       |                    |
       v                    v
+-------------+       +-------------+
| PC Pegawai  |       | PC Manager  |
| 192.168.2.x |       | 192.168.2.x |
+-------------+       +-------------+
       |                    |
       +---------+----------+
                 |
                 v
        +------------------+
        | SERVER APLIKASI   |
        | 192.168.2.197     |
        | Laravel + MySQL   |
        +------------------+
```

> **Aturan keras:** Server **tidak boleh** menerima koneksi autentikasi dari Internet. Akses Internet → `403 / DROP` di firewall.

---

## 2. PERUBAHAN BESAR DARI VERSI ONLINE

Versi sebelumnya menggunakan konsep yang lebih cocok untuk aplikasi Internet. Untuk **LAN Only**, kebijakan diubah total:

| Komponen | Versi Lama | LAN Only 2026 |
|----------|------------|---------------|
| Internet | Bisa digunakan | **Tidak diperlukan** |
| Cloudflare | Dipertimbangkan | **DILARANG / TIDAK DIPERLUKAN** |
| Google reCAPTCHA | Digunakan | **DILARANG** |
| HIBP | Digunakan | **DILARANG** |
| Email alert | SMTP publik | **Opsional, hanya server mail internal** |
| SMS | Alert | **Dihapus** |
| Cloud login | Bisa | **Tidak ada** |
| Login | Internet/LAN | **LAN saja** |
| Database | Server | **Server LAN** |
| MFA | TOTP | **Tetap, 100% offline** |
| WebAuthn | Cloud | **Bisa, via LAN HTTPS** |
| CAPTCHA | Cloud | **Self-hosted / lokal jika diperlukan** |
| Token | Bearer | **Session Cookie / Sanctum** |
| Refresh token | 7 hari | **Dapat digunakan, tetapi dibatasi LAN** |
| IP binding | Internet-oriented | **Subnet/device aware** |
| Device trust | Cloud notification | **Audit lokal** |
| Audit log | SIEM cloud | **Database + file lokal + backup** |
| Alert | Email/SMS | **Dashboard + Windows Event Log + audit lokal** |
| HTTPS | Public certificate | **HTTPS internal / Internal CA** |
| HSTS | Public domain | **Hanya jika HTTPS internal aktif** |

---

## 3. ARSITEKTUR KEAMANAN LAN

### 3.1 Model Keamanan Berlapis (Defense in Depth)

Tidak boleh ada satu lapisan yang dianggap sebagai satu-satunya pengaman.

```text
LAYER 1  → Network Firewall
LAYER 2  → Windows Firewall
LAYER 3  → LAN / VLAN Restriction
LAYER 4  → HTTPS Internal
LAYER 5  → Login Rate Limiting
LAYER 6  → Username + Password
LAYER 7  → MFA/TOTP untuk akun kritis
LAYER 8  → Session Management
LAYER 9  → Role & Permission
LAYER 10 → Audit Log
LAYER 11 → Monitoring & Incident Response
```

---

## 4. TOPOLOGI JARINGAN YANG DIREKOMENDASIKAN

Untuk lingkungan bank, sistem login ditempatkan pada **VLAN server/internal**.

```text
                    INTERNET
                       X
                       |
                  [Router ISP]
                       |
                  [MikroTik]
                       |
          +------------+-------------+
          |            |             |
       VLAN 10      VLAN 20       VLAN 90
       USER         SERVER        SECURITY
          |            |             |
          |            |             |
       PC User      APP SERVER     Monitoring
                    192.168.2.197
                         |
                  +------+------+
                  |             |
               Laravel        MySQL
```

**Kebijakan firewall antar-VLAN:**

```text
USER VLAN  --TCP 443-->  APPLICATION SERVER  [ALLOW]
USER VLAN  --TCP 3306--> MYSQL SERVER        [DENY]
INTERNET   ----------->  APPLICATION SERVER  [DENY]
```

> Database **tidak boleh** diakses langsung oleh komputer pengguna.

---

## 5. SERVER LOGIN

```text
IP          : 192.168.2.197
Port        : 443 HTTPS (produksi)
Fallback    : http://192.168.2.197:8080 (transisi, tanpa Secure cookie)
Application : Laravel 12
Frontend    : React + Vite
Database    : MySQL / MariaDB
Auth        : Laravel Sanctum (cookie-based)
Network     : LAN Only
```

Rekomendasi produksi:

```text
https://192.168.2.197
https://penggajian.intranet   ← ideal dengan Internal CA
```

> Jika masih `HTTP`, cookie `Secure` tidak dapat digunakan. Segera migrasi ke **HTTPS internal**.

---

## 6. TIDAK MENGGUNAKAN CLOUDFLARE

Karena sistem bersifat offline/LAN, alur autentikasi adalah:

```text
Browser → MikroTik / Switch → Windows Server → Laravel
```

**Bukan:**

```text
Browser → Internet → Cloudflare → Internet → Server
```

Cloudflare tidak diperlukan dan **dilarang** untuk autentikasi LAN.

---

## 7. LOGIN AUTHENTICATION

### 7.1 Faktor Utama

**Standar:**

```text
Username / Email + Password
```

**Akun kritis (wajib MFA):**

```text
Username + Password + TOTP / MFA
```

**Role yang wajib MFA:**

```text
super_administrator
it_administrator
finance
manager_operational
manager_marketing
```

Untuk pegawai biasa: `Username + Password`, MFA opsional sesuai kebijakan internal.

---

## 8. PASSWORD POLICY

```text
Minimum : 12 karakter
Maximum : 128 karakter
```

**Dilarang menggunakan:**

```text
password, 123456, 12345678, 123456789, qwerty,
admin, admin123, bprs123, mitraagro, penggajian,
nama pengguna, tanggal lahir, nomor pegawai
```

**Kebijakan utama:**

```text
MINIMUM 12 KARAKTER + TIDAK BOLEH UMUM + TIDAK BOLEH SAMA DENGAN 5 PASSWORD SEBELUMNYA
```

> Tidak diwajibkan harus selalu `upper+lower+angka+simbol` jika entropy sudah kuat, namun kombinasi tetap direkomendasikan.

---

## 9. PASSWORD BREACH CHECK — OFFLINE

**HIBP TIDAK digunakan** — membutuhkan Internet, sedangkan sistem `LAN ONLY`.

**Pengganti: Local Password Blocklist**

Lokasi:

```text
storage/security/password-blocklist.txt
```

Contoh isi:

```text
password
123456
12345678
qwerty
admin
admin123
password123
welcome
bprs123
```

> Untuk sistem lebih kuat, gunakan database hash password umum yang disimpan lokal. **Jangan pernah** menyimpan password plaintext.

---

## 10. PASSWORD HASHING

**Rekomendasi:** `Argon2id` — Fallback: `bcrypt`

```env
HASH_DRIVER=argon2id
# fallback: HASH_DRIVER=bcrypt
# BCRYPT_ROUNDS=12
```

Database hanya menyimpan:

```text
$argon2id$v=19$m=65536,t=4,p=1$...
```

Bukan `password = "Admin123!"`.

---

## 11. TWO FACTOR AUTHENTICATION

### 11.1 TOTP (RFC 6238)

```text
6 digit · 30 detik · window ±1 step
```

Alur:

```text
Password VALID → TOTP 123456 → VALID → LOGIN
```

> TOTP **tidak membutuhkan Internet**. Authenticator (Google Authenticator, Authy offline, dll.) menghasilkan kode secara offline.

---

## 12. RECOVERY CODE

Saat MFA diaktifkan, sistem generate:

```text
8 recovery codes (contoh: A8K4-P2M7, Q9T3-X5L8, ...)
```

Sifat:

```text
- hanya tampil SATU KALI
- disimpan pengguna secara aman (cetak / brankas)
- di-hash di database (bcrypt)
- hanya dapat digunakan SATU KALI
- setiap penggunaan diaudit: MFA_RECOVERY_USED
- TIDAK dikirim via email
```

---

## 13. CAPTCHA OFFLINE

**Google reCAPTCHA: TIDAK DIGUNAKAN**

Jika CAPTCHA diperlukan, gunakan **self-hosted**:

```text
3 gagal login → CAPTCHA lokal muncul → benar → login dapat dilanjutkan
```

> CAPTCHA **bukan** pertahanan utama. Pertahanan utama: `Rate Limit + Lockout + Audit + MFA`.

Rekomendasi paket: `mews/captcha` (self-hosted).

---

## 14. BRUTE FORCE PROTECTION

**Kebijakan lockout akun (eksponensial):**

```text
5  percobaan gagal → Lock 15 menit
6  gagal           → 30 menit
7  gagal           → 1 jam
8  gagal           → 2 jam
9  gagal           → 4 jam
10+ gagal          → maksimal 24 jam
```

**Rate limit tambahan:**

```text
5  login gagal / menit / akun + IP
20 percobaan   / jam   / IP  (global)
```

Server dapat memberikan **blokir IP sementara** (ban 1 jam).

---

## 15. PENTING — JANGAN MEMBUAT LOCKOUT MENJADI DoS

Karena ini LAN, administrator harus memiliki mekanisme **unlock**.

```http
POST /api/admin/users/{id}/unlock
```

Hanya `super_administrator` & `it_administrator` yang dapat unlock.

Wajib diaudit:

```text
ACCOUNT_UNLOCKED { admin_user_id, target_user_id, IP, timestamp, alasan }
```

---

## 16. SESSION MANAGEMENT

```text
Maksimal 2 sesi aktif / user
```

Contoh:

```text
PC Kantor 1 = aktif
PC Kantor 2 = aktif
PC Kantor 3 login → sesi tertua dicabut (prune)
```

Implementasi: `pruneSessions()` di `AuthenticationService`.

---

## 17. IDLE TIMEOUT

```text
Timeout: 15 menit tanpa aktivitas
```

```text
14 menit → peringatan "Sesi akan berakhir dalam 1 menit"
15 menit → session expired (401 idle_timeout)
```

> Server adalah sumber kebenaran; JavaScript hanya membantu UX.

---

## 18. ABSOLUTE SESSION TIMEOUT

```text
Maksimum: 8 jam (satu hari kerja)
```

```text
08:00 login → 16:00 wajib login kembali (meski aktif)
```

Refresh token **tidak boleh** melewati absolute timeout.

---

## 19. SESSION COOKIE

Untuk **LAN HTTPS**:

```http
Set-Cookie: __Host-session=...; Path=/; HttpOnly; Secure; SameSite=Strict
```

Larangan:

```text
localStorage
sessionStorage
```

```javascript
// DILARANG
localStorage.setItem("auth_token", token);
```

---

## 20. MENGAPA LOCALSTORAGE DILARANG

Jika terdapat XSS:

```text
XSS → JavaScript → localStorage → ambil token → account takeover
```

Dengan `HttpOnly`:

```text
XSS → JavaScript → tidak dapat membaca cookie HttpOnly → risiko berkurang
```

> Ini **bukan** berarti XSS menjadi tidak berbahaya, tetapi mengurangi risiko pencurian kredensial sesi.

---

## 21. TOKEN

Desain LAN Only:

```text
Laravel Sanctum + HTTP-only session cookie (cookie-based SPA auth)
```

Jika API membutuhkan token (opsional):

```text
access token { expires_at, abilities, user_id, created_at, last_used_at }
```

Larangan:

```text
abilities: ['*']  ← DILARANG
```

Gunakan scope spesifik:

```text
['access-api'] | ['payroll:read'] | ['payroll:write'] | ['approval:read'] | ['approval:approve']
```

---

## 22. DEVICE BINDING

Device fingerprint **bukan** identitas keamanan mutlak, tetapi dicatat untuk deteksi anomali:

```text
IP, User-Agent, hostname, device name, last_seen
```

Contoh log:

```text
USER: Budi | DEVICE: PC-FINANCE-01 | IP: 192.168.2.45 | UA: Chrome/... | LAST SEEN: 28-08-2026 14:20
```

Jika perubahan signifikan:

```text
USER BUDI: IP berubah + device berbeda → audit DEVICE_CHANGED
```

> Untuk LAN dengan DHCP, jangan membuat IP binding terlalu ketat.

---

## 23. SUBNET RESTRICTION

Server hanya menerima koneksi dari subnet yang ditentukan:

```text
Allow: 192.168.2.0/24  (192.168.2.1 — 192.168.2.255)
Deny : Internet, Public IP, subnet tidak dikenal
```

Middleware `EnsureLanAccess`:

```text
Request → IP client → 192.168.2.0/24? → YES lanjut / NO 403
```

> Pembatasan jaringan **wajib juga** dilakukan di firewall, bukan hanya Laravel.

---

## 24. WINDOWS FIREWALL

```text
ALLOW TCP 443  Source: 192.168.2.0/24   (HTTPS produksi)
ALLOW TCP 8080 Source: 192.168.2.0/24   (HTTP transisi, jika perlu)
ALLOW TCP 3306 Source: 127.0.0.1        (hanya server aplikasi)
DENY  TCP 3306 Source: ANY              ← JANGAN dibuka
```

---

## 25. MYSQL

Jika Laravel dan MySQL berada pada server yang sama, bind ke:

```text
bind-address = 127.0.0.1
```

```text
PC Pegawai --X--> TCP 3306 --X--> MySQL   (BLOCK)
Laravel    ----> 127.0.0.1:3306            (ALLOW)
```

---

## 26. PUBLIC INTERNET ACCESS

Server harus dicegah dari akses Internet jika kebijakan benar-benar offline:

```text
Internet --X--> Firewall --X--> LAN → Server  (BLOCK)
LAN → DHCP internal / DNS internal / NTP internal / Backup / Monitoring  (ALLOW)
```

**Tidak membutuhkan:** Google, Cloudflare, HIBP, SMTP Internet, SMS gateway, CDN, Google Fonts, Google CAPTCHA.

---

## 27. FRONTEND OFFLINE

Frontend **tidak boleh** bergantung pada CDN.

**DILARANG:**

```html
<script src="https://cdn.tailwindcss.com"></script>
<script src="https://cdn.jsdelivr.net/..."></script>
```

**Gunakan:**

```text
npm package + build Vite + asset lokal
```

Semua JS/CSS harus tersedia di server LAN.

---

## 28. GOOGLE FONT

**DILARANG:**

```html
<link href="https://fonts.googleapis.com" rel="stylesheet">
```

**Gunakan:**

```text
/public/fonts  (self-hosted)  atau  system font
```

Aplikasi tetap berjalan meski `Internet = OFF`.

---

## 29. HTTPS INTERNAL

Untuk keamanan maksimal:

```text
https://penggajian.intranet
```

dengan **Internal CA**.

```text
Internal CA → Certificate → penggajian.intranet → Windows Client (trust CA)
```

> Certificate CA harus di-install / dipercaya oleh komputer kantor via Group Policy.

---

## 30. HSTS

Hanya aktifkan jika **HTTPS sudah benar-benar aktif**:

```http
Strict-Transport-Security: max-age=31536000; includeSubDomains
```

Jika masih HTTP:

```text
JANGAN mengaktifkan HSTS (akan menyebabkan masalah akses)
```

---

## 31. SECURITY HEADERS

Untuk HTTPS internal:

```http
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
Referrer-Policy: same-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
Content-Security-Policy: default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'
Cross-Origin-Opener-Policy: same-origin
```

> CSP harus disesuaikan dengan React/Vite aktual. Jangan langsung menerapkan CSP yang mematikan aplikasi — uji bertahap.

---

## 32. HPKP

```text
TIDAK DIGUNAKAN — HPKP sudah deprecated.
```

Pengganti: `Internal CA + certificate management + TLS` yang baik.

---

## 33. CORS

Karena aplikasi LAN berada pada origin internal, **CORS tidak boleh `*`**:

```text
Allowed: https://penggajian.intranet , https://192.168.2.197
Deny   : *
```

Gunakan origin yang benar-benar digunakan aplikasi (`SANCTUM_STATEFUL_DOMAINS`).

---

## 34. AUDIT LOGIN

Setiap aktivitas autentikasi **wajib** dicatat. Event minimal:

```text
LOGIN_SUCCESS, LOGIN_FAILED, LOGIN_BLOCKED, LOGIN_LOCKED, LOGIN_INACTIVE,
LOGOUT, LOGOUT_ALL,
SESSION_CREATED, SESSION_EXPIRED, SESSION_IDLE_EXPIRED, SESSION_REVOKED,
PASSWORD_CHANGED, PASSWORD_CHANGE_FAILED,
MFA_ENABLED, MFA_DISABLED, MFA_SUCCESS, MFA_FAILED, MFA_RECOVERY_USED,
DEVICE_NEW, DEVICE_CHANGED,
ACCOUNT_LOCKED, ACCOUNT_UNLOCKED,
USER_ACTIVATED, USER_DEACTIVATED
```

---

## 35. DATA AUDIT

Skema minimal:

```text
id, user_id, action, severity, ip_address, user_agent, device_name,
request_id, timestamp, metadata, previous_hash, current_hash, created_at
```

Audit log **tidak boleh** mudah dihapus oleh user biasa (append-only, delete-protection).

---

## 36. HASH CHAIN

Audit menggunakan hash chain untuk tamper-evident:

```text
LOG 1: hash = H( record1 ) = ABC
LOG 2: previous_hash = ABC, hash = H(ABC + record2) = DEF
LOG 3: previous_hash = DEF, hash = H(DEF + record3) = XYZ
```

Jika LOG 2 dimodifikasi → `LOG 3 previous_hash != DEF` → **integritas gagal**.

Verifikasi: `php artisan audit:verify-chain` (harus `PASS`).

---

## 37. AUDIT STORAGE

Karena offline, simpan di 3 lapis:

```text
Database Audit + File Audit + Backup terpisah
D:\AuditLogs\  +  D:\Backup\Audit\  → NAS internal / Server backup internal
```

> Ideal: backup harian ke NAS internal, retensi minimal 1 tahun untuk audit keuangan.

---

## 38. ALERT TANPA INTERNET

**Tidak menggunakan:** SMS, Email Internet, Cloud SIEM.

**Sebagai gantinya:**

```text
Dashboard Security + Audit Log + Windows Event Log + Local Alert
```

Contoh dashboard:

```text
SECURITY MONITOR — 28 Aug 2026 14:30
LOGIN FAILED       17
ACCOUNT LOCKED      2
NEW DEVICE          1
MFA FAILED          3
SUSPICIOUS IP       1
STATUS: WARNING
```

---

## 39. ALERT KE IT ADMIN

Jika tersedia mail server internal:

```text
Laravel → SMTP INTERNAL → IT Admin (tetap offline)
```

Jika tidak ada mail server:

```text
Dashboard + Windows Event Log + Audit → sudah cukup sebagai baseline
```

---

## 40. LOGIN FLOW FINAL

```text
                USER
                  |
                  v
          POST /api/login
                  |
                  v
        CHECK LAN SOURCE (192.168.2.0/24?)
          |
          +-------+-------+
          |               |
        VALID           INVALID → 403
          |
          v
       RATE LIMIT
          |
          v
       ACCOUNT ACTIVE? → NO → 423
          |
          v
       LOCKED? → YES → 423 + Retry-After
          |
          v
      PASSWORD CHECK → FAIL → increment + audit LOGIN_FAILED → LOCK?
          |
        SUCCESS → RESET COUNTER → CHECK MFA?
                  |
              +---+---+
              |       |
             YES      NO
              |       |
              v       v
            TOTP   SESSION (Sanctum cookie)
              |
           +--+--+
           |     |
         FAIL    OK → SESSION → DASHBOARD
           |
         AUDIT MFA_FAILED
```

---

## 41. LOGIN ENDPOINT

```http
POST /api/login
Content-Type: application/json
```

Input:

```json
{
  "email": "user@internal",
  "password": "********"
}
```

**Urutan server:**

```text
1. Check LAN (EnsureLanAccess)
2. Rate limit (5/menit email|IP, 20/jam IP)
3. Check is_active
4. Check locked_until
5. Verify password (Argon2id/bcrypt)
6. Update login tracking (last_login_at/ip/ua, reset failed)
7. Check MFA (jika privilegi → requires_mfa)
8. Create session (HttpOnly cookie, max 2)
9. Audit (LOGIN_SUCCESS / LOGIN_FAILED)
10. Return authenticated user + session
```

---

## 42. MFA FLOW

```text
POST /api/login → PASSWORD VALID → MFA ENABLED?
                                     |
                                    YES → requires_mfa=true
                                     |
                                     v
                           POST /api/2fa/verify { totp: "123456" }
                                     |
                               TOTP VALID?
                                +----+----+
                                |         |
                               NO        YES → SESSION → DASHBOARD
                                |
                              AUDIT MFA_FAILED
```

---

## 43. ENDPOINT AUTHENTICATION

**Public LAN (throttle ketat):**

```text
POST /api/login
POST /api/2fa/verify
```

**Authenticated (`auth:sanctum` + `EnsureUserIsActive` + `IdleTimeout`):**

```text
GET    /api/me
POST   /api/logout
POST   /api/logout-all
GET    /api/sessions
DELETE /api/sessions/{id}
POST   /api/2fa/setup
POST   /api/2fa/confirm
DELETE /api/2fa/disable
GET    /api/devices
DELETE /api/devices/{id}
```

**Semua endpoint bisnis:**

```text
auth:sanctum + role + permission + audit
```

---

## 44. ROLE SECURITY

Login berhasil ≠ bebas melakukan semua tindakan.

```text
LOGIN → AUTHENTICATED → ROLE → PERMISSION → MODULE → ACTION
```

Contoh:

```text
Pegawai  : + Laporan Harian, Slip Gaji | X Approval, Setting Payroll
Finance  : + Payroll, BPJS, PPh21, Slip | X User Management
Super Administrator: + User, Role, Security, Audit, Configuration (full)
```

> Frontend menyembunyikan tombol **tidak cukup** — backend wajib `canApprove()` / `Gate::authorize()`.

---

## 45. USER ACTIVE STATUS

```text
Kolom: is_active boolean default true
```

Jika pegawai keluar:

```text
is_active = false → revoke semua session + token + MFA session (instant)
```

> User **tidak boleh dihapus** jika masih direferensikan data payroll (gunakan soft-deactivate + `deactivated_at/by`).

---

## 46. PASSWORD CHANGE

Ganti password harus meminta:

```text
current_password + new_password + new_password_confirmation (+ MFA jika admin)
```

Setelah berhasil:

```text
REVOKE ALL SESSIONS (kecuali sesi saat ini opsional) + audit PASSWORD_CHANGED
```

> Mencegah sesi lama tetap hidup setelah kredensial berubah.

---

## 47. ADMIN USER MANAGEMENT

Pembuatan user hanya oleh:

```text
super_administrator, it_administrator
```

**DILARANG:**

```text
POST /api/register  ← publik / terbuka untuk semua LAN user
```

Gunakan provisioning resmi + audit.

---

## 48. DEFAULT ACCOUNT

**DILARANG keras:**

```text
admin / admin123 / password / demo123 / bprs123
```

Seeder production **tidak boleh** membuat password yang diketahui publik.

Akun produksi dibuat via:

```bash
php artisan user:create
# atau provisioning administrator yang diaudit
```

Seeder demo hanya boleh jalan di `APP_ENV=local`.

---

## 49. DEVELOPMENT MODE

```text
Development : APP_ENV=local,       APP_DEBUG=true   (hanya komputer developer)
Production  : APP_ENV=production,  APP_DEBUG=false  (WAJIB, zero tolerance)
```

> Meskipun server offline, `APP_DEBUG=true` tetap **DILARANG** di produksi — LAN bukan alasan membiarkan stack trace bocor.

---

## 50. .ENV PRODUCTION

```env
APP_ENV=production
APP_DEBUG=false
APP_URL=https://penggajian.intranet

SESSION_DRIVER=database
SESSION_SECURE_COOKIE=true
SESSION_SAME_SITE=strict
SESSION_LIFETIME=15

SANCTUM_STATEFUL_DOMAINS=penggajian.intranet
SANCTUM_EXPIRATION=null

HASH_DRIVER=argon2id

# SMTP internal (opsional, hanya jika ada mail server LAN)
MAIL_MAILER=smtp
MAIL_HOST=mail.intranet
MAIL_PORT=587
```

> Jangan simpan `APP_KEY`, database password, secret, MFA secret di Git.

---

## 51. DATABASE SECURITY

```text
- No public access, No remote phpMyAdmin (atau localhost only)
- No shared database password, No default root remote login
- Port 3306 bind 127.0.0.1
- User DB terpisah per aplikasi (least privilege)
```

---

## 52. PHP SECURITY

Production `php.ini`:

```ini
display_errors = Off
log_errors = On
expose_php = Off
```

Jangan menampilkan stack trace Laravel kepada user (gunakan `APP_DEBUG=false`).

---

## 53. FILE SECURITY

Folder berikut **tidak boleh** dapat diakses browser:

```text
/.env → 403
/.git → 403
/vendor → 403
/storage/logs → 403
/database → 403
/tests → 403
/node_modules → 403
```

Deployment ideal hanya mengekspos folder `public/` via DocumentRoot.

---

## 54. API SECURITY

Semua API bisnis wajib:

```text
HTTPS + Sanctum + Role + Permission + Validation + Rate Limit + Audit
```

Jangan hanya mengandalkan frontend.

---

## 55. SECURITY MIDDLEWARE

Direkomendasikan:

```text
EnsureLanAccess          → tolak non-LAN
EnsureUserIsActive       → tolak user non-aktif instant
IdleTimeout              → 15 menit
AbsoluteSessionTimeout   → 8 jam
SecurityHeaders          → HSTS, CSP, nosniff, dll.
AuditAuthentication      → catat semua event auth
CheckRole / CheckPermission → otorisasi modul
```

---

## 56. MIDDLEWARE EXECUTION

```text
Request
  → EnsureLanAccess
  → SecurityHeaders
  → Session / Auth (Sanctum)
  → EnsureUserIsActive
  → IdleTimeout
  → AbsoluteTimeout
  → Permission / Role
  → Controller
```

---

## 57. IP ALLOWLIST

Untuk modul sangat sensitif (`Payroll`, `Approval`, `User Management`, `Security`, `Audit`):

```text
Allow: 192.168.2.10, 192.168.2.11, 192.168.2.12
       atau subnet 192.168.2.0/24
```

Untuk finance/admin, **pembatasan workstation statis** lebih baik daripada device fingerprint saja.

---

## 58. DEVICE REGISTRATION

Data device:

```text
device_id, device_name, user_id, ip, user_agent,
fingerprint_hash, registered_at, last_seen_at, status, revoked_at
```

Jika device baru → audit `DEVICE_NEW` → IT verification → revoke jika tidak sah.

Contoh: `PC-FINANCE-01`, `PC-FINANCE-02`, `PC-HRD-01`.

---

## 59. SECURITY DASHBOARD

IT Admin memiliki Security Dashboard:

```text
SECURITY STATUS — 28 Aug 2026
Active Users             24
Active Sessions          31
Failed Login              8 (10m)
Locked Users              1
New Devices               2
MFA Failed                3
Audit Chain              PASS
LAN Status               PASS
Internet Exposure        BLOCKED
```

Menampilkan: Active Sessions, Failed Login, Locked Account, MFA Events, New Devices, Suspicious IP, Password Changes, Audit Integrity.

---

## 60. MONITORING

Monitoring lokal (tanpa Internet):

```text
Laravel Log + Audit Database + Windows Event Log + MikroTik Log + Firewall Log
(+ Wazuh / ELK jika tersedia, di server internal)
```

---

## 61. DETEKSI ANOMALI

Contoh kasus:

```text
User Finance login 08:00 IP 192.168.2.20 → login 08:05 IP 192.168.2.90 → DEVICE_CHANGED
30 LOGIN_FAILED dari satu workstation → IP_SUSPICIOUS → ban sementara
Login jam aneh (02:00) untuk role finance → alert
```

---

## 62. INCIDENT RESPONSE

**Kasus 1 — Brute Force:**

```text
LOGIN_FAILED x5 → LOCK ACCOUNT → AUDIT → IT REVIEW → unlock manual jika sah
```

**Kasus 2 — Akun dicurigai diambil alih:**

```text
Revoke All Sessions → Disable User (is_active=false) → Reset Password → Reset MFA → Audit Investigation
```

**Kasus 3 — Device tidak dikenal:**

```text
DEVICE_NEW → Audit → IT Verification → Revoke jika tidak sah → paksa ganti password
```

---

## 63. LOGOUT

```http
POST /api/logout      → revoke current session + audit LOGOUT
POST /api/logout-all  → revoke seluruh session user + audit LOGOUT_ALL
```

FE wajib menghapus state memory dan redirect ke `/login`.

---

## 64. SECURITY PIN

PIN approval **terpisah** dari login:

```text
Login Password ≠ Approval PIN
```

Larangan:

```text
PIN = password | PIN = tanggal lahir | PIN = 123456
```

PIN disimpan hashed (bcrypt/argon2id), percobaan dibatasi (3 gagal → lock 10 menit).

---

## 65. PEMISAHAN LOGIN DAN APPROVAL

```text
LOGIN (Password + MFA) → Identity Authentication → Application Access
TRANSACTION → APPROVAL PIN → Authorization (konfirmasi transaksi)
```

```text
Password  → "Siapa saya?" (Identity)
Permission→ "Apa yang boleh saya lakukan?" (Authorization)
PIN       → "Saya benar-benar mengonfirmasi transaksi ini." (Confirmation)
```

---

## 66. WEBAUTHN / PASSKEY

WebAuthn dapat digunakan sebagai tahap lanjutan **setelah** `HTTPS INTERNAL` tersedia:

```text
PC → Security Key / Passkey → Browser → Laravel (internal, tanpa Internet)
```

**Prioritas: P2** — setelah `Password + MFA + Session + Audit` stabil.

---

## 67. FITUR YANG DIHAPUS DARI VERSI INTERNET

```text
Google reCAPTCHA, HIBP API, Cloudflare auth/Turnstile,
SMS OTP, Email OTP Internet, Magic Link, Social Login,
Google/Microsoft Login, Public OAuth, Public CDN,
Public Google Fonts, Cloud SIEM, Public webhook
```

> Alasan: `SISTEM = OFFLINE / LAN ONLY`.

---

## 68. FITUR YANG TETAP DIGUNAKAN

```text
Password Hashing (Argon2id/bcrypt), Rate Limiting, Account Lockout,
MFA/TOTP, Session Timeout, Absolute Timeout, HttpOnly + Secure + SameSite,
CSRF Protection, Security Headers, LAN Restriction, Firewall,
Role/Permission, Audit Log + Hash Chain, Device Tracking,
Session Revocation, User Active/Inactive, Password History,
Local CAPTCHA, Internal Monitoring, Backup
```

---

## 69. STRUKTUR DATABASE

### users

```text
id, name, email (unique), password (hashed), role, is_active,
failed_login_attempts, locked_until,
last_login_at, last_login_ip, last_user_agent,
two_factor_secret (encrypted), two_factor_confirmed_at, two_factor_recovery_codes (encrypted, hashed),
password_changed_at, password_history (json, 5 hash terakhir), must_change_password,
deactivated_at, deactivated_by,
created_at, updated_at
```

### sessions

```text
id, user_id, ip_address, user_agent, device_name,
last_activity, created_at, expires_at, revoked_at
```

### trusted_devices

```text
id, user_id, device_name, fingerprint_hash,
ip_address, user_agent, trusted_at, last_seen_at, revoked_at
```

### audit_logs

```text
id, user_id, action, severity, ip_address, user_agent, device_name,
request_id, metadata (json), previous_hash, current_hash, created_at
```

### refresh_tokens (opsional, jika pakai refresh rotation)

```text
id, user_id, token_hash, expires_at, revoked_at, replaced_by, ip, user_agent, created_at
```

---

## 70. FILE STRUCTURE — BACKEND

```text
backend/
├── app/
│   ├── Http/
│   │   ├── Controllers/Api/
│   │   │   ├── AuthController.php
│   │   │   ├── TwoFactorController.php
│   │   │   ├── SessionController.php
│   │   │   ├── DeviceController.php
│   │   │   └── UserManagementController.php
│   │   └── Middleware/
│   │       ├── EnsureLanAccess.php
│   │       ├── EnsureUserIsActive.php
│   │       ├── IdleTimeout.php
│   │       ├── AbsoluteSessionTimeout.php
│   │       └── SecurityHeaders.php
│   ├── Models/
│   │   ├── User.php
│   │   ├── TrustedDevice.php
│   │   ├── AuditLog.php
│   │   └── Session.php
│   └── Services/
│       ├── AuthenticationService.php
│       ├── TwoFactorService.php
│       ├── SessionSecurityService.php
│       └── AuditSecurityService.php
```

---

## 71. FRONTEND

```text
frontend-web/src/
├── contexts/
│   └── AuthContext.tsx
├── pages/
│   ├── LoginPage.tsx
│   ├── TwoFactorVerifyPage.tsx
│   ├── TwoFactorSetupPage.tsx
│   ├── SecuritySessionsPage.tsx
│   ├── SecurityDevicesPage.tsx
│   └── SecurityAuditPage.tsx
├── hooks/
│   └── useIdleTimeout.ts
└── services/
    └── api.ts
```

---

## 72. AUTHCONTEXT

**DILARANG:**

```javascript
localStorage.setItem("auth_token", token);
localStorage.getItem("auth_token");
```

**Gunakan:**

```text
HttpOnly Cookie (Sanctum) + session state (memory / React state)
```

Kredensial tidak boleh tersedia sebagai plaintext yang dapat dibaca JavaScript.

---

## 73. CSRF

Jika menggunakan **cookie-based authentication**, CSRF Protection **wajib aktif**:

```text
Browser → CSRF Token (X-XSRF-TOKEN) + Session Cookie → Laravel (VerifyCsrfToken)
```

Laravel Sanctum menangani CSRF untuk SPA via `/sanctum/csrf-cookie`.

---

## 74. CORS UNTUK LAN

**DILARANG:**

```http
Access-Control-Allow-Origin: *
```

**Gunakan origin eksplisit:**

```http
Access-Control-Allow-Origin: https://penggajian.intranet
Access-Control-Allow-Origin: https://192.168.2.197
```

Konfigurasi di `config/cors.php` & `SANCTUM_STATEFUL_DOMAINS`.

---

## 75. RATE LIMIT API

```text
LOGIN              : 5  / menit / user+IP
IP global          : 20 / jam   / IP
2FA verify         : 5  / menit / user
Password change    : 5  / jam   / user
User management    : 60 / jam
API authenticated  : 120 / menit / user
```

Endpoint sensitif (`2FA`, `password change`) lebih ketat.

---

## 76. PASSWORD HISTORY

Simpan maksimal **5 password sebelumnya** (hash):

```text
Password baru → cek history (Hash::check) → sama → reject
                                     → berbeda → accept + push history
```

---

## 77. FORCE PASSWORD CHANGE

```text
Kolom: must_change_password boolean default false
```

Jika admin membuat user dengan temporary password → `must_change_password = true`:

```text
LOGIN → must_change_password? → redirect Change Password → Dashboard
```

---

## 78. AKUN NONAKTIF

Jika `is_active = false`:

```text
LOGIN → 423 BLOCK
TOKEN → 401 REJECT (middleware EnsureUserIsActive)
SESSION → REVOKE (semua)
MFA SESSION → REVOKE
```

Tidak perlu menghapus user (arsip untuk historis payroll).

---

## 79. SESSION REVOKE

Administrator dapat:

```text
View Sessions → Revoke Session (satu) → Revoke All → Disable User
```

Contoh:

```text
USER: finance01
  PC-FINANCE-01  192.168.2.20  Active  [REVOKE]
  PC-FINANCE-02  192.168.2.21  Active  [REVOKE]
```

Setiap revoke diaudit `SESSION_REVOKED`.

---

## 80. REGRESI AUTHENTICATION

Setiap perubahan auth **wajib** menjalankan checklist berikut (semua PASS):

```text
[ ] Login benar
[ ] Login salah (pesan generik)
[ ] User tidak ditemukan (pesan generik)
[ ] Password salah
[ ] User inactive (423)
[ ] Account locked (423 + Retry-After)
[ ] Rate limit (429)
[ ] MFA benar → session terbit
[ ] MFA salah → 422 + audit
[ ] Recovery code sekali pakai → sukses → audit
[ ] Session timeout (idle 15m)
[ ] Absolute timeout (8j)
[ ] Logout (revoke current)
[ ] Logout all (revoke semua)
[ ] Password change (wajib current_password)
[ ] Password history (reuse ditolak)
[ ] Device registration (DEVICE_NEW)
[ ] Device revoke
[ ] Role restriction (403)
[ ] Permission restriction (403)
[ ] CSRF (403 jika token salah)
[ ] Security headers (ada di response)
[ ] LAN restriction (403 jika IP luar subnet)
[ ] Audit chain (php artisan audit:verify-chain PASS)
```

---

## 81. TEST KHUSUS OFFLINE

Cabut koneksi Internet → `Internet OFF`, lalu uji:

```text
Login, MFA, Dashboard, Payroll, Absensi, Slip Gaji, Logout, Audit
→ Semua harus tetap PASS
```

Jika login gagal ketika Internet dicabut → terdapat **dependency online yang harus dihilangkan**.

---

## 82. TEST CDN

Gunakan DevTools → Network, pastikan **tidak ada** request ke:

```text
google.com, googleapis.com, gstatic.com,
cloudflare.com, cdnjs.com, jsdelivr.net, unpkg.com
```

Aplikasi harus hanya menghubungi `LAN SERVER`.

---

## 83. TEST DNS

DNS internal harus resolve dengan benar:

```text
penggajian.intranet → 192.168.2.197  (internal, bukan public IP)
```

`nslookup penggajian.intranet` harus mengembalikan IP LAN.

---

## 84. TEST INTERNET EXPOSURE

Dari luar jaringan (Internet publik):

```text
PUBLIC INTERNET --X--> SERVER → NO CONNECTION (BLOCKED)
```

Server **tidak boleh** memiliki public NAT, port forwarding, atau reverse proxy publik.

---

## 85. WINDOWS FIREWALL CHECKLIST

```text
[ ] Port 443 hanya dari LAN (192.168.2.0/24)
[ ] Port 8080 jika diperlukan hanya LAN
[ ] Port 3306 TIDAK terbuka ke user (hanya 127.0.0.1)
[ ] RDP hanya subnet admin
[ ] SMB dibatasi
[ ] phpMyAdmin localhost / internal admin only
[ ] Tidak ada port forwarding Internet
```

---

## 86. MIKROTIK CHECKLIST

```text
[ ] WAN → Server BLOCK
[ ] WAN → Database BLOCK
[ ] User VLAN → Server HTTPS ALLOW
[ ] User VLAN → MySQL BLOCK
[ ] Admin VLAN → Server HTTPS ALLOW
[ ] Admin VLAN → Management sesuai kebutuhan
[ ] VLAN Security → monitoring
[ ] Tidak ada dst-nat ke server aplikasi
```

---

## 87. PRODUKSI

Sebelum produksi:

```bash
# .env
APP_DEBUG=false
APP_ENV=production

php artisan config:cache
php artisan route:cache
php artisan view:cache
```

Pastikan **tidak ada**: `demo account`, `admin123`, `demo123`, `test password`.

---

## 88. BACKUP AUTHENTICATION

Backup minimal (harian, terpisah dari server utama):

```text
Database, .env (terenkripsi), Audit Logs, Certificates,
Internal CA configuration, Application configuration
```

> Jangan menyimpan backup hanya di server yang sama.

---

## 89. BACKUP DATABASE

Contoh struktur:

```text
D:\Backup\Payroll\2026-08-28\
  ├── payroll.sql
  └── audit.sql   → ideal: dikirim ke NAS Internal

Server → NAS Internal (otomatis harian)
```

---

## 90. SOP PENGGUNA

Pengguna **wajib**:

```text
1. Gunakan akun sendiri — jangan berbagi akun.
2. Jangan membagikan password / OTP / MFA.
3. Jangan menggunakan akun orang lain.
4. Lock Windows (Win+L) ketika meninggalkan komputer.
5. Logout setelah selesai.
6. Laporkan device asing / login mencurigakan ke IT.
7. Ganti password jika diminta sistem.
8. Jaga recovery codes di tempat aman.
```

---

## 91. SOP IT ADMIN

IT **wajib**:

```text
1.  Membuat akun via provisioning resmi (bukan register publik).
2.  Memberikan role minimum (least privilege).
3.  Mengaktifkan MFA untuk akun kritis.
4.  Menonaktifkan akun pegawai keluar dalam 1x24 jam + revoke session.
5.  Memeriksa audit log berkala (LOGIN_FAILED, LOCKOUT, DEVICE_NEW).
6.  Melakukan review user berkala (triwulan).
7.  Melakukan backup & uji restore backup.
8.  Memeriksa firewall, port, dan device terdaftar.
9.  Menjalankan audit:verify-chain (mingguan).
10. Tidak membagikan akun super_administrator.
11. Menyimpan recovery codes admin di brankas.
12. Menguji skenario offline (Internet OFF) sebelum rilis.
```

---

## 92. USER ACCOUNT LIFECYCLE

```text
REQUEST → APPROVAL → CREATE ACCOUNT → ASSIGN ROLE → ACTIVATE → MFA
→ USE → REVIEW (berkala) → DEACTIVATE → REVOKE SESSION → ARCHIVE
```

> **Jangan** `DELETE USER` — data payroll membutuhkan referensi historis (gunakan `is_active=false`).

---

## 93. SECURITY LEVEL

### LEVEL 1 — NETWORK

```text
LAN only, Firewall, VLAN, No public exposure
```

### LEVEL 2 — APPLICATION

```text
Authentication, Authorization, CSRF, CORS, Rate Limit
```

### LEVEL 3 — IDENTITY

```text
Password, MFA, Session, Device
```

### LEVEL 4 — DATA

```text
Encryption, Hash, Audit, Backup
```

### LEVEL 5 — MONITORING

```text
Audit, Alert, Detection, Incident Response
```

---

## 94. PRIORITAS IMPLEMENTASI

### P0 — WAJIB (sebelum produksi)

```text
[ ] LAN restriction + Firewall
[ ] APP_DEBUG=false + APP_ENV=production
[ ] Password min 12 + blocklist lokal
[ ] Argon2id / bcrypt 12 + re-hash
[ ] Rate limit (5/menit + 20/jam) + Account lockout eksponensial
[ ] is_active + EnsureUserIsActive
[ ] Session timeout (idle 15m + absolute 8j) + max 2 sesi
[ ] Audit login (LOGIN_SUCCESS/FAILED/LOCKOUT/MFA/LOGOUT/DEVICE)
[ ] Role + Permission
[ ] HttpOnly + Secure + SameSite=Strict + CSRF
[ ] Security headers (HSTS jika HTTPS, CSP, nosniff, DENY)
[ ] Database restriction (bind 127.0.0.1)
```

### P0.5 — AKUN KRITIS

```text
[ ] TOTP + Recovery codes (8x, hashed, sekali pakai)
[ ] MFA enforcement untuk super_administrator, it_administrator, finance
[ ] Session revoke + Admin audit + unlock manual
```

### P1

```text
[ ] Device management (fingerprint, trusted_devices)
[ ] Local CAPTCHA (mews/captcha, setelah 3 gagal)
[ ] Password history (5 terakhir) + must_change_password
[ ] Security dashboard + Local alert + Windows Event Log
[ ] Internal monitoring + NAS backup
```

### P2

```text
[ ] WebAuthn / Passkeys (FIDO2)
[ ] Wazuh / ELK internal SIEM
[ ] Network anomaly detection
[ ] Internal CA automation + cert rotation
```

---

## 95. CHECKLIST FINAL PRODUKSI

### NETWORK

```text
[ ] Server hanya LAN, tidak ada public IP / port forwarding
[ ] Firewall aktif (Windows + MikroTik) + VLAN sesuai
[ ] Database tidak dapat diakses user
```

### APPLICATION

```text
[ ] APP_ENV=production, APP_DEBUG=false, APP_KEY aman (rotate)
[ ] HTTPS internal aktif, Security headers, CSRF, CORS strict, Rate limit
```

### AUTHENTICATION

```text
[ ] Password min 12, Argon2id/bcrypt, Account lockout eksponensial
[ ] MFA privilegi aktif, Session max 2, Idle 15m, Absolute 8j, Logout revoke
```

### TOKEN / SESSION

```text
[ ] localStorage token DIHAPUS, HttpOnly + Secure + SameSite=Strict
[ ] Session server-side + revoke berfungsi
```

### AUDIT

```text
[ ] LOGIN_SUCCESS, LOGIN_FAILED, LOCKOUT, MFA, LOGOUT, DEVICE, PASSWORD_CHANGE, USER_DEACTIVATED
[ ] HASH CHAIN PASS, BACKUP harian
```

### OFFLINE

```text
[ ] Tidak ada Google API, Cloudflare, HIBP, CDN, Google Fonts, public CAPTCHA, public OAuth, SMS gateway
[ ] Tidak ada dependency Internet — Internet OFF tetap login PASS
```

---

## 96. ACCEPTANCE TEST

Sistem hanya dinyatakan **READY** jika:

```text
INTERNET OFF → LOGIN PASS → MFA PASS → DASHBOARD PASS → PAYROLL PASS → AUDIT PASS → LOGOUT PASS
```

Dan:

```text
USER INTERNET --X--> SERVER  (BLOCKED)
USER LAN      -----> SERVER  (ALLOW)
```

---

## 97. KONSEP KEAMANAN FINAL

Sistem tidak boleh bergantung pada asumsi:

```text
"Karena ini LAN maka aman."  ← SALAH
```

LAN juga dapat mengalami:

```text
insider threat, malware, credential theft, rogue device,
ARP spoofing, session theft, brute force, XSS, CSRF, misconfiguration
```

Model keamanan tetap:

```text
ZERO TRUST DI DALAM LAN
LAN ≠ Trusted Automatically
```

Setiap request tetap diperiksa:

```text
Network + Identity + Session + Role + Permission + Audit
```

---

## 98. ARSITEKTUR FINAL 2026

```text
                  INTERNET
                     X
                     |
               [FIREWALL]
                     |
              +------+------+
              |             |
           VLAN USER     VLAN ADMIN
              |             |
              +------+------+
                     |
                     v
            +-------------------+
            | APPLICATION SERVER |
            | 192.168.2.197      |
            | Laravel 12         |
            | React / Vite       |
            +---------+-----------+
                      |
              +-------+-------+
              |               |
              v               v
           SESSION          MYSQL
           AUTH              DB
              |
              v
             MFA (TOTP)
              |
              v
        ROLE + PERMISSION
              |
              v
          APPLICATION
              |
              v
          AUDIT LOG (hash chain)
              |
              v
        INTERNAL BACKUP (NAS)
```

---

## 99. KESIMPULAN

Dokumen keamanan versi sebelumnya yang berorientasi aplikasi Internet **tidak digunakan lagi** sebagai baseline.

Baseline baru adalah:

```text
OFFLINE
NO INTERNET DEPENDENCY + LAN RESTRICTION + FIREWALL + HTTPS INTERNAL
+ PASSWORD STRONG (12+) + ARGON2ID + MFA PRIVILEGED + ACCOUNT LOCKOUT
+ RATE LIMIT + HTTPONLY COOKIE + SESSION CONTROL (2 sesi, 15m idle, 8j absolute)
+ ROLE/PERMISSION + AUDIT HASH CHAIN + DEVICE MANAGEMENT
+ LOCAL MONITORING + BACKUP
```

Fitur cloud berikut **tidak lagi menjadi bagian sistem**:

```text
Google reCAPTCHA, HIBP, Cloudflare, SMS, Public OAuth,
Public Email, CDN, Google Fonts, Cloud SIEM, dll.
```

Untuk lingkungan **PT BPRS Mitra Agro Usaha**, keamanan jaringan, firewall, VLAN, autentikasi aplikasi, MFA, audit log, dan kontrol akses harus diperlakukan sebagai **satu sistem keamanan terpadu**, bukan sekadar fitur halaman login.

> **Dokumen ini menjadi baseline `v4.0 — LAN ONLY HARDENED` dan menggantikan seluruh kebijakan autentikasi `v3.0` yang berorientasi Internet.**

---

*— End of Document — v4.0 · 28 Agustus 2026 · STRICT LAN / OFFLINE ONLY · PT BPRS Mitra Agro Usaha —*

Email	Role	Password
superadmin@penggajian.com (mailto:superadmin@penggajian.com)	super_administrator	SuperAdmin@12345678
direktur-utama@penggajian.com (mailto:direktur-utama@penggajian.com)	direktur_utama	DirekturUtama@12345678
direktur-operasional@penggajian.com (mailto:direktur-operasional@penggajian.com)	direktur_operasional	DirekturOps@12345678
direktur-bisnis@penggajian.com (mailto:direktur-bisnis@penggajian.com)	direktur_bisnis	DirekturBisnis@12345678
komisaris@penggajian.com (mailto:komisaris@penggajian.com)	komisaris	Komisaris@12345678
hrd@penggajian.com (mailto:hrd@penggajian.com)	hrd	Hrd@12345678Abc
sdi@penggajian.com (mailto:sdi@penggajian.com)	sdi	Sdi@12345678Abc
accounting@penggajian.com (mailto:accounting@penggajian.com)	accounting	Accounting@12345678
finance@penggajian.com (mailto:finance@penggajian.com)	finance	Finance@12345678
kepala-divisi@penggajian.com (mailto:kepala-divisi@penggajian.com)	kepala_divisi	KDivisi@12345678
kepala-cabang@penggajian.com (mailto:kepala-cabang@penggajian.com)	kepala_cabang	KCabang@12345678
kepala-kantorkas@penggajian.com (mailto:kepala-kantorkas@penggajian.com)	kepala_kantor_kas	KKas@12345678Abc
supervisor@penggajian.com (mailto:supervisor@penggajian.com)	supervisor	Supervisor@12345678
auditor@penggajian.com (mailto:auditor@penggajian.com)	auditor_internal	Auditor@12345678
spi@penggajian.com (mailto:spi@penggajian.com)	spi	Spi@12345678Abc
it-admin@penggajian.com (mailto:it-admin@penggajian.com)	it_administrator	ItAdmin@12345678
pegawai@penggajian.com (mailto:pegawai@penggajian.com)	pegawai	Pegawai@12345678