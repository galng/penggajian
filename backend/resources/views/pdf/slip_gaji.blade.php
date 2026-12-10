<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Slip Gaji</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Helvetica', 'Arial', sans-serif; font-size: 10px; color: #333; }
        .page { width: 190mm; padding: 10mm 10mm 8mm; margin: 0 auto; position: relative; }
        .watermark { position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%) rotate(-45deg); font-size: 36px; color: rgba(180, 180, 180, 0.12); font-weight: 800; text-align: center; pointer-events: none; white-space: nowrap; z-index: -1; }
        .header { text-align: center; margin-bottom: 6px; }
        .header .company { font-size: 16px; font-weight: 800; color: #0D47A1; }
        .header .logo-img { max-height: 40px; margin-bottom: 4px; }
        .header .title { font-size: 15px; font-weight: 700; color: #333; margin-top: 2px; }
        .header .subtitle { font-size: 11px; color: #666; margin-top: 1px; }
        .qr-section { position: absolute; top: 10mm; right: 10mm; text-align: center; }
        .qr-section img { width: 50px; height: 50px; }
        .qr-section .qr-uuid { font-size: 5px; color: #999; margin-top: 1px; max-width: 55px; word-break: break-all; }
        .divider { height: 2px; background: #0D47A1; margin: 6px 0; border: none; }
        .info { width: 100%; margin: 4px 0; }
        .info td { padding: 2px 4px; font-size: 10px; }
        .info .lbl { font-weight: 600; color: #555; width: 70px; }
        .info .val { color: #333; }
        .body-table { width: 100%; border-collapse: collapse; margin: 6px 0; }
        .body-table td { vertical-align: top; width: 50%; padding: 0 6px; }
        .col-title { font-size: 11px; font-weight: 700; color: #0D47A1; text-align: center; border-bottom: 2px solid #0D47A1; padding-bottom: 4px; margin-bottom: 4px; }
        .pot-title { color: #D32F2F; border-bottom-color: #D32F2F; }
        .item-row { display: flex; justify-content: space-between; padding: 2px 0; font-size: 10px; }
        .item-label { color: #555; }
        .item-value { font-weight: 600; text-align: right; }
        .item-total { display: flex; justify-content: space-between; padding: 3px 0; font-size: 10px; font-weight: 700; border-top: 1px solid #ccc; margin-top: 4px; }
        .footer-summary { background: #f5f5f5; padding: 8px 12px; margin: 6px 0; border-radius: 4px; }
        .footer-row { display: flex; justify-content: space-between; padding: 2px 0; font-size: 10px; }
        .gaji-bersih { font-size: 14px; font-weight: 800; color: #0D47A1; }
        .gaji-bersih-val { font-size: 16px; font-weight: 800; color: #1E88E5; }
        .sign { display: flex; justify-content: space-around; margin-top: 20px; }
        .sign-col { text-align: center; flex: 1; }
        .sign-label { font-size: 10px; font-weight: 600; color: #555; margin-bottom: 4px; }
        .sign-space { height: 40px; border-bottom: 1px solid #333; margin: 0 auto; max-width: 120px; }
        .sign-name { font-size: 10px; font-weight: 700; color: #333; margin-top: 2px; }
        .sign-jabatan { font-size: 8px; color: #888; }
        .print-date { font-size: 7px; color: #999; margin-top: 8px; text-align: right; }
        .footer-info { display: flex; justify-content: space-between; font-size: 6px; color: #bbb; margin-top: 4px; }
        .hash-text { font-size: 5px; color: #ccc; text-align: center; margin-top: 4px; word-break: break-all; }
    </style>
</head>
<body>
    <div class="page">
        @php
            $baseUrl = request()->schemeAndHttpHost();
        @endphp

        <div class="watermark">DOKUMEN DIGITAL — TANDA TANGAN ELEKTRONIK</div>

        <div class="qr-section">
            @php
                $qrVerifyUrl = $baseUrl . '/api/payrolls/slip/verify?uuid=' . ($payroll->uuid ?? '');
                $qrText = 'SLIP:' . $payroll->id . '|UUID:' . ($payroll->uuid ?? '') . '|EMP:' . $payroll->employee_id . '|PER:' . $payroll->periode . '|STS:' . $payroll->status;
                if (isset($docHash)) {
                    $qrText .= '|HASH:' . $docHash . '|VERIFY:' . $qrVerifyUrl;
                }
            @endphp
            <img src="https://api.qrserver.com/v1/create-qr-code/?size=100x100&data={{ urlencode($qrText) }}" alt="QR" />
            <div class="qr-uuid">{{ substr($payroll->uuid ?? '', 0, 12) }}...</div>
        </div>

        <div class="header">
            @if($logo)
                <img src="{{ $logo }}" alt="Logo" class="logo-img" />
            @else
                <div class="company">PT. BPRS Mitra Agro Usaha</div>
            @endif
            <div class="title">SLIP GAJI</div>
            <div class="subtitle">{{ $payroll->periode }}</div>
        </div>
        <hr class="divider">

        <table class="info">
            <tr>
                <td class="lbl">NIK</td>
                <td class="val">: {{ $employee->nik ?? '-' }}</td>
                <td class="lbl">Nama</td>
                <td class="val">: {{ $employee->user?->name ?? $employee->nik ?? '-' }}</td>
            </tr>
            <tr>
                <td class="lbl">Jabatan</td>
                <td class="val">: {{ $employee->position ?? '-' }}</td>
                <td class="lbl">Status</td>
                <td class="val">: {{ $employee->employment_status ?? '-' }}</td>
            </tr>
            <tr>
                <td class="lbl">Periode</td>
                <td class="val">: {{ $payroll->periode }}</td>
                <td class="lbl">UUID</td>
                <td class="val">: {{ substr($payroll->uuid ?? '-', 0, 12) }}...</td>
            </tr>
        </table>
        <hr class="divider">

        <table class="body-table">
            <tr>
                <td>
                    <div class="col-title">PENDAPATAN</div>
                    @foreach($pendapatanList as $item)
                        <div class="item-row">
                            <span class="item-label">{{ $item['label'] }}</span>
                            <span class="item-value">Rp {{ number_format($item['value'], 0, ',', '.') }}</span>
                        </div>
                    @endforeach
                    <div class="item-total">
                        <span>Total Pendapatan</span>
                        <span style="color:#1E88E5;">Rp {{ number_format($totalPendapatan, 0, ',', '.') }}</span>
                    </div>
                </td>
                <td>
                    <div class="col-title pot-title">POTONGAN</div>
                    @foreach($potonganList as $item)
                        <div class="item-row">
                            <span class="item-label">{{ $item['label'] }}</span>
                            <span class="item-value" style="color:#D32F2F;">Rp {{ number_format($item['value'], 0, ',', '.') }}</span>
                        </div>
                    @endforeach
                    <div class="item-total">
                        <span>Total Potongan</span>
                        <span style="color:#D32F2F;">Rp {{ number_format($totalPotongan, 0, ',', '.') }}</span>
                    </div>
                </td>
            </tr>
        </table>
        <hr class="divider">

        <div class="footer-summary">
            <div class="footer-row">
                <span>Total Pendapatan</span>
                <span>Rp {{ number_format($totalPendapatan, 0, ',', '.') }}</span>
            </div>
            <div class="footer-row">
                <span>Total Potongan</span>
                <span style="color:#D32F2F;">Rp {{ number_format($totalPotongan, 0, ',', '.') }}</span>
            </div>
            <hr class="divider" style="margin:4px 0;">
            <div class="footer-row">
                <span class="gaji-bersih">GAJI BERSIH</span>
                <span class="gaji-bersih-val">Rp {{ number_format($gajiBersih, 0, ',', '.') }}</span>
            </div>
        </div>

        <div class="sign">
            <div class="sign-col">
                <div class="sign-label">Diserahkan</div>
                <div class="sign-space"></div>
                <div class="sign-name">{{ $validated['nama_diserahkan'] ?? '(........................)' }}</div>
                <div class="sign-jabatan">Admin</div>
            </div>
            <div class="sign-col">
                <div class="sign-label">Menyetujui</div>
                <div class="sign-space"></div>
                <div class="sign-name">{{ $validated['nama_menyetujui'] ?? '(........................)' }}</div>
                <div class="sign-jabatan">Direktur Utama</div>
            </div>
            <div class="sign-col">
                <div class="sign-label">Penerima</div>
                <div class="sign-space"></div>
                <div class="sign-name">{{ $validated['nama_penerima'] ?? ($employee->user?->name ?? $employee->nik ?? '-') }}</div>
            </div>
        </div>

        <div class="print-date">
            Dicetak: {{ now()->locale('id')->isoFormat('D MMMM YYYY') }}
        </div>

        <div class="footer-info">
            <span>ID: {{ $payroll->id }} | UUID: {{ $payroll->uuid ?? '-' }}</span>
            <span>Status: {{ $payroll->status }}</span>
        </div>

        @if(isset($docHash))
            <div class="hash-text">Hash: {{ $docHash }} | Verifikasi: {{ $baseUrl }}/api/payrolls/slip/verify?uuid={{ $payroll->uuid ?? '' }}</div>
        @endif
    </div>
</body>
</html>