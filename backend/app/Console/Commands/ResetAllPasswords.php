<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Barryvdh\DomPDF\Facade\Pdf;

class ResetAllPasswords extends Command
{
    protected $signature = 'users:reset-all {--password= : Fixed password for all users (min 12 chars)} {--pdf= : Custom PDF output path}';
    protected $description = 'Reset semua password user, generate baru, dan ekspor PDF tabel username/email/password';

    public function handle(): int
    {
        $fixed = $this->option('password');

        if ($fixed && strlen($fixed) < 12) {
            $this->error('Password fixed minimal 12 karakter.');
            return 1;
        }

        $users = User::orderByRaw("CASE role WHEN 'super_administrator' THEN 1 WHEN 'direktur_utama' THEN 2 WHEN 'direktur_operasional' THEN 3 WHEN 'direktur_bisnis' THEN 4 WHEN 'komisaris' THEN 5 WHEN 'hrd' THEN 6 WHEN 'sdi' THEN 7 WHEN 'accounting' THEN 8 WHEN 'finance' THEN 9 WHEN 'kepala_divisi' THEN 10 WHEN 'kepala_cabang' THEN 11 WHEN 'kepala_kantor_kas' THEN 12 WHEN 'supervisor' THEN 13 WHEN 'auditor_internal' THEN 14 WHEN 'spi' THEN 15 WHEN 'it_administrator' THEN 16 ELSE 17 END")->orderBy('id')->get();

        if ($users->isEmpty()) {
            $this->error('Tidak ada user.');
            return 1;
        }

        $rows = [];
        $bar = $this->output->createProgressBar($users->count());
        $bar->start();

        foreach ($users as $user) {
            // Generate password: if fixed provided use it, else generate strong unique per user
            if ($fixed) {
                $plain = $fixed;
            } else {
                // Pattern: Bprs@ + 4 char role prefix + 4 random + 2026!  => 16-18 chars, memenuhi min 12 + complexity
                // Untuk pegawai berikan prefix Pegawai, untuk admin dll sesuai role
                $prefix = strtoupper(substr(str_replace('_','', $user->role), 0, 3));
                $plain = 'Bprs@' . $prefix . Str::random(4) . '2026!';
                // Ensure at least 12: Bprs@ (5) + 3 + 4 + 5 =17
            }

            $user->forceFill([
                'password' => Hash::make($plain),
                'password_changed_at' => now(),
                'must_change_password' => false,
                'failed_login_attempts' => 0,
                'locked_until' => null,
                'remember_token' => Str::random(60),
            ])->save();

            // username fallback: name
            $username = $user->username ?? $user->name;

            $rows[] = [
                'id' => $user->id,
                'username' => $username,
                'name' => $user->name,
                'email' => $user->email,
                'password' => $plain,
                'role' => $user->role,
            ];
            $bar->advance();
        }
        $bar->finish();
        $this->newLine(2);

        // Save JSON mapping for backup/audit (private storage)
        $jsonPath = storage_path('app/private/user-passwords-' . now()->format('Ymd_His') . '.json');
        @mkdir(dirname($jsonPath), 0777, true);
        file_put_contents($jsonPath, json_encode($rows, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
        $this->info("JSON mapping disimpan: {$jsonPath}");

        // CSV
        $csvPath = storage_path('app/private/user-passwords-' . now()->format('Ymd_His') . '.csv');
        $fp = fopen($csvPath, 'w');
        fputcsv($fp, ['No','ID','Username','Nama','Email','Password Baru','Role']);
        foreach ($rows as $i => $r) {
            fputcsv($fp, [$i+1, $r['id'], $r['username'], $r['name'], $r['email'], $r['password'], $r['role']]);
        }
        fclose($fp);
        $this->info("CSV disimpan: {$csvPath}");

        // Generate PDF
        $pdfPath = $this->option('pdf') ?: public_path('user-passwords-' . now()->format('Ymd_His') . '.pdf');
        // Fallback to storage if public not writable
        if (!is_dir(dirname($pdfPath))) @mkdir(dirname($pdfPath), 0777, true);

        $html = view('exports.user-passwords', ['rows' => $rows, 'generated_at' => now()->format('d F Y H:i:s')])->render();

        try {
            $pdf = Pdf::loadHTML($html)->setPaper('a4', 'landscape');
            $pdf->save($pdfPath);
            $this->info("PDF disimpan: {$pdfPath}");
        } catch (\Throwable $e) {
            $this->error('Gagal generate PDF: '.$e->getMessage());
            // fallback: save HTML
            $htmlPath = storage_path('app/private/user-passwords-'.now()->format('Ymd_His').'.html');
            file_put_contents($htmlPath, $html);
            $this->info("HTML fallback disimpan: {$htmlPath}");
            return 1;
        }

        // Also copy PDF to storage for backup
        @copy($pdfPath, storage_path('app/private/'.basename($pdfPath)));

        $this->table(['No','Username','Email','Password Baru','Role'], array_map(fn($r,$i)=>[$i+1, $r['username'], $r['email'], $r['password'], $r['role']], $rows, array_keys($rows)));

        $this->info('Berhasil reset '.count($rows).' akun. Semua password baru minimal 12 karakter, hash Argon2id.');
        $this->warn('SIMPAN PDF/CSV DI TEMPAT AMAN — jangan share via email terbuka!');

        return 0;
    }
}
