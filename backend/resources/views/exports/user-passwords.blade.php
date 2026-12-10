<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Daftar Akun & Password Baru - Penggajian LAN v4.0</title>
    <style>
        * { margin:0; padding:0; box-sizing:border-box; }
        body { font-family: 'Helvetica','Arial',sans-serif; font-size:8px; color:#1e293b; }
        .page { padding:12px 16px; }
        .header { text-align:center; margin-bottom:10px; border-bottom:3px solid #0ea5e9; padding-bottom:8px; }
        .header .company { font-size:14px; font-weight:800; color:#0f172a; }
        .header .title { font-size:12px; font-weight:700; color:#0ea5e9; margin-top:2px; }
        .header .sub { font-size:7px; color:#64748b; margin-top:4px; }
        .meta { display:flex; justify-content:space-between; font-size:7px; color:#475569; margin-bottom:8px; }
        .meta span { background:#f1f5f9; padding:3px 6px; border-radius:4px; }
        .warn { background:#fef3c7; border:1px solid #f59e0b; color:#92400e; padding:6px 8px; border-radius:6px; font-size:7px; margin-bottom:8px; line-height:1.4; }
        table { width:100%; border-collapse:collapse; }
        th { background:#0f172a; color:#fff; font-size:7px; padding:4px 3px; text-align:left; font-weight:700; }
        td { padding:3px; font-size:7px; border-bottom:1px solid #e2e8f0; vertical-align:top; word-break:break-all; }
        tr:nth-child(even) td { background:#f8fafc; }
        .badge { display:inline-block; padding:1px 5px; border-radius:999px; font-size:6px; font-weight:700; color:#fff; }
        .badge-super { background:#dc2626; }
        .badge-direktur { background:#0ea5e9; }
        .badge-hrd { background:#059669; }
        .badge-it { background:#6366f1; }
        .badge-pegawai { background:#64748b; }
        .pwd { font-family:'Courier New',monospace; font-weight:700; color:#0f172a; background:#fff; border:1px solid #e2e8f0; padding:2px 4px; border-radius:3px; }
        .foot { margin-top:10px; display:flex; justify-content:space-between; font-size:7px; color:#94a3b8; border-top:1px solid #e2e8f0; padding-top:6px; }
        .sign { margin-top:14px; display:flex; justify-content:space-around; }
        .sign-col { text-align:center; width:140px; }
        .sign-line { border-top:1px solid #1e293b; margin-top:36px; padding-top:4px; font-size:7px; }
        .page-num { font-size:6px; color:#94a3b8; text-align:right; margin-top:4px; }
    </style>
</head>
<body>
    <div class="page">
        <div class="header">
            <div class="company">PT. BPRS Mitra Agro Usaha — Sistem Penggajian LAN Only v4.0</div>
            <div class="title">DAFTAR AKUN & PASSWORD BARU (RESET MASSAL)</div>
            <div class="sub">Dokumen Rahasia — Hanya untuk Super Administrator • Simpan di brankas • Jangan foto/share via WhatsApp terbuka</div>
        </div>

        <div class="meta">
            <span>Generated: {{ $generated_at }}</span>
            <span>Total Akun: {{ count($rows) }} • LAN: 192.168.2.197:8080</span>
            <span>Hash: Argon2id • Min 12 char • BCRYPT_ROUNDS=12</span>
        </div>

        <div class="warn">
            <strong>⚠️ PERHATIAN:</strong> Password di bawah sudah di-hash Argon2id di database. Simpan dokumen ini di tempat aman, lalu hapus file digital setelah dicetak. User diminta ganti password saat login pertama jika `must_change_password=true` (saat ini diset <strong>false</strong> agar bisa langsung login). Jika bocor, segera jalankan `php artisan users:reset-all` lagi.
        </div>

        <table>
            <thead>
                <tr>
                    <th style="width:22px;">No</th>
                    <th style="width:28px;">ID</th>
                    <th>Username / Nama</th>
                    <th>Email (Login)</th>
                    <th style="width:110px;">Password Baru</th>
                    <th style="width:95px;">Role</th>
                </tr>
            </thead>
            <tbody>
                @foreach($rows as $i => $r)
                <tr>
                    <td>{{ $i+1 }}</td>
                    <td>{{ $r['id'] }}</td>
                    <td>
                        <div style="font-weight:700;">{{ $r['username'] }}</div>
                        <div style="font-size:6px; color:#64748b;">{{ $r['name'] }}</div>
                    </td>
                    <td style="color:#0ea5e9; font-weight:600;">{{ $r['email'] }}</td>
                    <td><span class="pwd">{{ $r['password'] }}</span></td>
                    <td>
                        @php
                            $cls = str_contains($r['role'],'super') ? 'badge-super' : (str_contains($r['role'],'direktur') ? 'badge-direktur' : (in_array($r['role'],['hrd','sdi','accounting','finance']) ? 'badge-hrd' : ( $r['role']=='it_administrator' ? 'badge-it' : 'badge-pegawai')));
                        @endphp
                        <span class="badge {{ $cls }}">{{ $r['role'] }}</span>
                    </td>
                </tr>
                @endforeach
            </tbody>
        </table>

        <div class="foot">
            <span>Dokumen: user-passwords-{{ now()->format('Ymd_His') }}.pdf</span>
            <span>Dicetak: {{ now()->locale('id')->isoFormat('D MMMM YYYY HH:mm') }} WIB • Halaman 1</span>
        </div>

        <div class="sign">
            <div class="sign-col">
                <div style="font-size:7px; color:#475569;">Dibuat Oleh</div>
                <div class="sign-line">Super Administrator</div>
            </div>
            <div class="sign-col">
                <div style="font-size:7px; color:#475569;">Mengetahui</div>
                <div class="sign-line">Direktur Utama</div>
            </div>
            <div class="sign-col">
                <div style="font-size:7px; color:#475569;">IT Administrator</div>
                <div class="sign-line">(Tanda Tangan & Stempel)</div>
            </div>
        </div>
        <div style="margin-top:8px; font-size:6px; color:#64748b; text-align:center;">
            LAN Only • 2 sesi • Idle 15m • Absolut 8j • Audit hash-chain • Simpan 7 tahun per SOP
        </div>
    </div>
</body>
</html>
