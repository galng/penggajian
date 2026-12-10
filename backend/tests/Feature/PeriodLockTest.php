<?php

namespace Tests\Feature;

use App\Models\Employee;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PeriodLockTest extends TestCase
{
    use RefreshDatabase;

    private function actingAsAdmin(): User
    {
        $user = User::factory()->create(['role' => 'super_administrator']);
        Sanctum::actingAs($user);
        return $user;
    }

    private function makeEmployee(): Employee
    {
        $empUser = User::factory()->create(['role' => 'pegawai']);
        return Employee::factory()->create(['user_id' => $empUser->id]);
    }

    public function test_salary_group_old_period_is_rejected(): void
    {
        $this->actingAsAdmin();
        $employee = $this->makeEmployee();

        $oldPeriode = now()->subMonths(2)->format('Y-m');

        $response = $this->postJson('/api/salary-groups', [
            'employee_id' => $employee->id,
            'periode' => $oldPeriode,
            'gaji_pokok' => 5000000,
        ]);

        $response->assertStatus(422);
        $response->assertJsonStructure(['message', 'errors' => ['periode']]);
        $this->assertDatabaseMissing('salary_groups', [
            'employee_id' => $employee->id,
            'periode' => $oldPeriode,
        ]);
    }

    public function test_salary_group_current_period_is_allowed(): void
    {
        $this->actingAsAdmin();
        $employee = $this->makeEmployee();

        $currentPeriode = now()->format('Y-m');

        $response = $this->postJson('/api/salary-groups', [
            'employee_id' => $employee->id,
            'periode' => $currentPeriode,
            'gaji_pokok' => 5000000,
        ]);

        $response->assertStatus(201);
        $this->assertDatabaseHas('salary_groups', [
            'employee_id' => $employee->id,
            'periode' => $currentPeriode,
        ]);
    }

    public function test_bpjs_calculate_all_old_period_is_rejected(): void
    {
        $this->actingAsAdmin();
        $this->makeEmployee();

        $oldPeriode = now()->subMonths(2)->format('Y-m');

        $response = $this->postJson('/api/bpjs/calculate-all', [
            'periode' => $oldPeriode,
        ]);

        $response->assertStatus(422);
        $response->assertJsonStructure(['message', 'errors' => ['periode']]);
    }

    public function test_payroll_generate_old_period_is_rejected(): void
    {
        $this->actingAsAdmin();
        $employee = $this->makeEmployee();

        $oldPeriode = now()->subMonths(2)->format('Y-m');

        $response = $this->postJson('/api/payrolls/generate', [
            'employee_id' => $employee->id,
            'periode' => $oldPeriode,
        ]);

        $response->assertStatus(422);
        $response->assertJsonStructure(['message', 'errors' => ['periode']]);
    }
}
