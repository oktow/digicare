<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('insiden', function (Blueprint $table) {
            if (! Schema::hasColumn('insiden', 'no_investigasi')) {
                $table->string('no_investigasi', 30)->nullable()->after('grading_risiko');
            }
            if (! Schema::hasColumn('insiden', 'penyebab_langsung')) {
                $table->text('penyebab_langsung')->nullable()->after('no_investigasi');
            }
            if (! Schema::hasColumn('insiden', 'akar_masalah')) {
                $table->text('akar_masalah')->nullable()->after('penyebab_langsung');
            }
            if (! Schema::hasColumn('insiden', 'rekomendasi')) {
                $table->text('rekomendasi')->nullable()->after('akar_masalah');
            }
            if (! Schema::hasColumn('insiden', 'tindak_lanjut_investigasi')) {
                $table->text('tindak_lanjut_investigasi')->nullable()->after('rekomendasi');
            }
            if (! Schema::hasColumn('insiden', 'ketua_tim')) {
                $table->string('ketua_tim', 100)->nullable()->after('tindak_lanjut_investigasi');
            }
            if (! Schema::hasColumn('insiden', 'anggota_tim')) {
                $table->text('anggota_tim')->nullable()->after('ketua_tim');
            }
            if (! Schema::hasColumn('insiden', 'tanggal_investigasi')) {
                $table->date('tanggal_investigasi')->nullable()->after('anggota_tim');
            }
        });

        if (! $this->hasIndex('insiden', 'insiden_no_investigasi_unique')) {
            Schema::table('insiden', function (Blueprint $table) {
                $table->unique('no_investigasi', 'insiden_no_investigasi_unique');
            });
        }
    }

    public function down(): void
    {
        if ($this->hasIndex('insiden', 'insiden_no_investigasi_unique')) {
            Schema::table('insiden', function (Blueprint $table) {
                $table->dropUnique('insiden_no_investigasi_unique');
            });
        }

        $columns = array_values(array_filter([
            'no_investigasi',
            'penyebab_langsung',
            'akar_masalah',
            'rekomendasi',
            'tindak_lanjut_investigasi',
            'ketua_tim',
            'anggota_tim',
            'tanggal_investigasi',
        ], fn (string $column) => Schema::hasColumn('insiden', $column)));

        if ($columns !== []) {
            Schema::table('insiden', function (Blueprint $table) use ($columns) {
                $table->dropColumn($columns);
            });
        }
    }

    private function hasIndex(string $table, string $index): bool
    {
        return collect(Schema::getIndexes($table))
            ->contains(fn (array $item) => ($item['name'] ?? '') === $index);
    }
};
