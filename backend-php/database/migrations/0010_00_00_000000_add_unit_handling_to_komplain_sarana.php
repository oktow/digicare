<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement(
            "ALTER TABLE `komplain` MODIFY COLUMN `sarana_komplain` ".
            "ENUM('Langsung','Hallo_Murjani','Kotak_Saran','Unit_Handling_Komplain') NULL"
        );
    }

    public function down(): void
    {
        DB::statement(
            "ALTER TABLE `komplain` MODIFY COLUMN `sarana_komplain` VARCHAR(50) NULL"
        );
    }
};
