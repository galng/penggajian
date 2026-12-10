<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('positions', function (Blueprint $table) {
            $table->string('kategori', 50)->nullable()->default('staff')->after('nama');
        });

        $rules = [
            'eksekutif' => ['direktur', 'komisaris', 'dewan pengawas', 'pemegang saham', 'manajer', 'ketua'],
            'non_staff' => ['security', 'driver', 'office boy', 'pickup service', 'penaksir', 'teller', 'admin'],
            'training' => ['training'],
        ];

        $positions = DB::table('positions')->get(['id', 'nama']);
        foreach ($positions as $position) {
            $name = strtolower($position->nama);
            $kategori = 'staff';

            if (str_contains($name, 'training')) {
                $kategori = 'training';
            } else {
                foreach ($rules['eksekutif'] as $keyword) {
                    if (str_contains($name, $keyword)) {
                        $kategori = 'eksekutif';
                        break;
                    }
                }
                if ($kategori === 'staff') {
                    foreach ($rules['non_staff'] as $keyword) {
                        if (str_contains($name, $keyword)) {
                            $kategori = 'non_staff';
                            break;
                        }
                    }
                }
            }

            DB::table('positions')->where('id', $position->id)->update(['kategori' => $kategori]);
        }
    }

    public function down(): void
    {
        Schema::table('positions', function (Blueprint $table) {
            $table->dropColumn('kategori');
        });
    }
};
