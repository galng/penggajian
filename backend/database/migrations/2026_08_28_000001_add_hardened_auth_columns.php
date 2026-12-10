<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (!Schema::hasColumn('users', 'is_active')) {
                $table->boolean('is_active')->default(true)->after('role');
            }
            if (!Schema::hasColumn('users', 'failed_login_attempts')) {
                $table->integer('failed_login_attempts')->default(0)->after('is_active');
            }
            if (!Schema::hasColumn('users', 'locked_until')) {
                $table->timestamp('locked_until')->nullable()->after('failed_login_attempts');
            }
            if (!Schema::hasColumn('users', 'last_user_agent')) {
                $table->text('last_user_agent')->nullable()->after('last_login_ip');
            }
            if (!Schema::hasColumn('users', 'two_factor_secret')) {
                $table->text('two_factor_secret')->nullable()->after('last_user_agent');
            }
            if (!Schema::hasColumn('users', 'two_factor_confirmed_at')) {
                $table->timestamp('two_factor_confirmed_at')->nullable()->after('two_factor_secret');
            }
            if (!Schema::hasColumn('users', 'two_factor_recovery_codes')) {
                $table->text('two_factor_recovery_codes')->nullable()->after('two_factor_confirmed_at');
            }
            if (!Schema::hasColumn('users', 'password_changed_at')) {
                $table->timestamp('password_changed_at')->nullable()->after('two_factor_recovery_codes');
            }
            if (!Schema::hasColumn('users', 'password_history')) {
                $table->json('password_history')->nullable()->after('password_changed_at');
            }
            if (!Schema::hasColumn('users', 'must_change_password')) {
                $table->boolean('must_change_password')->default(false)->after('password_history');
            }
            if (!Schema::hasColumn('users', 'deactivated_at')) {
                $table->timestamp('deactivated_at')->nullable()->after('must_change_password');
            }
            if (!Schema::hasColumn('users', 'deactivated_by')) {
                $table->unsignedBigInteger('deactivated_by')->nullable()->after('deactivated_at');
            }
        });

        Schema::table('personal_access_tokens', function (Blueprint $table) {
            if (!Schema::hasColumn('personal_access_tokens', 'ip_address')) {
                $table->string('ip_address', 45)->nullable()->after('last_used_at');
            }
            if (!Schema::hasColumn('personal_access_tokens', 'user_agent_hash')) {
                $table->string('user_agent_hash', 64)->nullable()->after('ip_address');
            }
            if (!Schema::hasColumn('personal_access_tokens', 'last_active_at')) {
                $table->timestamp('last_active_at')->nullable()->after('user_agent_hash');
            }
            if (!Schema::hasColumn('personal_access_tokens', 'device_name')) {
                $table->string('device_name', 100)->nullable()->after('last_active_at');
            }
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $cols = ['is_active','failed_login_attempts','locked_until','last_user_agent','two_factor_secret','two_factor_confirmed_at','two_factor_recovery_codes','password_changed_at','password_history','must_change_password','deactivated_at','deactivated_by'];
            foreach ($cols as $c) {
                if (Schema::hasColumn('users', $c)) $table->dropColumn($c);
            }
        });
        Schema::table('personal_access_tokens', function (Blueprint $table) {
            foreach (['ip_address','user_agent_hash','last_active_at','device_name'] as $c) {
                if (Schema::hasColumn('personal_access_tokens', $c)) $table->dropColumn($c);
            }
        });
    }
};
