<?php

use App\Http\Controllers\Api\ApprovalController;
use App\Http\Controllers\Api\AttendanceController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BpjsController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\EmployeeController;
use App\Http\Controllers\Api\EmployeeRiwayatController;
use App\Http\Controllers\Api\IncentiveController;
use App\Http\Controllers\Api\MonthlyAttendanceController;
use App\Http\Controllers\Api\OvertimeController;
use App\Http\Controllers\Api\PayrollController;
use App\Http\Controllers\Api\LoanController;
use App\Http\Controllers\Api\PPH21Controller;
use App\Http\Controllers\Api\ProductivityIncentiveController;
use App\Http\Controllers\Api\SalaryGroupController;
use App\Http\Controllers\Api\AuditLogController;
use App\Http\Controllers\Api\SettingsController;
use App\Http\Controllers\Api\UserManagementController;
use App\Http\Controllers\Api\PositionController;
use App\Http\Controllers\Api\SalaryTierController;
use App\Http\Controllers\Api\GradeReferenceController;
use App\Http\Controllers\Api\KomponenGajiController;
use App\Http\Controllers\Api\IncomeComponentController;
use App\Http\Controllers\Api\DeductionComponentController;
use App\Http\Controllers\Api\PayrollFormulaController;
use App\Http\Controllers\Api\SalaryIncreaseSettingController;
use App\Http\Controllers\Api\MappingGradeJabatanController;
use App\Http\Controllers\Api\BenefitPegawaiController;
use App\Http\Controllers\Api\LandingContentController;
use App\Http\Controllers\Api\SalaryPlanningController;
use App\Http\Controllers\Api\GradeDashboardController;
use App\Http\Controllers\Api\ThrController;
use App\Http\Controllers\Api\PPH21ComponentMappingController;
use App\Http\Controllers\Api\BpjsSettingController;
use App\Http\Controllers\Api\OvertimeSettingController;
use App\Http\Controllers\Api\AbsensiInsentifSettingController;
use App\Http\Controllers\Api\InsentifDepositoSettingController;
use App\Http\Controllers\Api\DeviceController;
use App\Http\Controllers\Api\TwoFactorController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login'])->middleware(['lan','throttle:login','throttle:login-ip']);
Route::get('/landing-content', [LandingContentController::class, 'index']);
Route::get('/settings', [SettingsController::class, 'index']);

Route::middleware(['auth:sanctum','active','idle','absolute'])->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/logout-all', [AuthController::class, 'logoutAll']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::get('/sessions', [AuthController::class, 'sessions']);
    Route::delete('/sessions/{tokenId}', [AuthController::class, 'revokeSession']);
    Route::get('/security/overview', [AuthController::class, 'securityOverview']);
    Route::get('/dashboard', [DashboardController::class, 'index']);

    Route::put('/profile', [AuthController::class, 'updateProfile']);
    // 2FA
    Route::post('/2fa/setup', [TwoFactorController::class, 'setup']);
    Route::post('/2fa/confirm', [TwoFactorController::class, 'confirm']);
    Route::delete('/2fa/disable', [TwoFactorController::class, 'disable']);
    Route::get('/2fa/status', [TwoFactorController::class, 'status']);
    // Devices
    Route::get('/devices', [DeviceController::class, 'index']);
    Route::delete('/devices/{id}', [DeviceController::class, 'destroy']);

    Route::post('/pin/setup', [ApprovalController::class, 'setupPin'])->middleware('role:super_administrator,direktur_utama,direktur_operasional,direktur_bisnis,kepala_divisi,kepala_cabang');
    Route::post('/pin/change', [ApprovalController::class, 'changePin'])->middleware('role:super_administrator,direktur_utama,direktur_operasional,direktur_bisnis,kepala_divisi,kepala_cabang');
    Route::get('/pin/status', function () {
        $user = request()->user();
        return response()->json([
            'success' => true,
            'data' => [
                'has_pin' => $user->hasPin(),
                'pin_set_at' => $user->pin_set_at,
            ],
        ]);
    });
});

Route::middleware(['auth:sanctum','active','idle','absolute', 'scope-pegawai', 'role:super_administrator,direktur_utama,direktur_operasional,direktur_bisnis,komisaris,hrd,sdi,accounting,finance,kepala_divisi,kepala_cabang,kepala_kantor_kas,supervisor,auditor_internal,spi,it_administrator,pegawai'])->group(function () {
    Route::get('/employees', [EmployeeController::class, 'index']);
    Route::get('/employees/{employee}', [EmployeeController::class, 'show']);
    Route::get('/employees/{employee}/settings', [EmployeeController::class, 'settings']);
    Route::get('/employees/{employee}/calculate-salary', [EmployeeController::class, 'calculateSalary']);
    Route::get('/positions/list', [PositionController::class, 'list']);
    // Riwayat pegawai - read routes (all view roles)
    Route::get("/employees/{employee}/riwayat/{type}", [EmployeeRiwayatController::class, 'index'])->whereIn('type', ['jabatan','grade','gaji','pendidikan','pelatihan','sertifikasi','organisasi','penghargaan','prestasi','promosi','mutasi','sp','disiplin','penilaian','kontrak','mcu']);
    Route::get("/employees/{employee}/riwayat/{type}/{id}", [EmployeeRiwayatController::class, 'show'])->whereIn('type', ['jabatan','grade','gaji','pendidikan','pelatihan','sertifikasi','organisasi','penghargaan','prestasi','promosi','mutasi','sp','disiplin','penilaian','kontrak','mcu']);
    Route::get('/salary-tiers', [SalaryTierController::class, 'index']);
    Route::get('/salary-tiers/calculate', [SalaryTierController::class, 'calculate']);
    Route::get('/salary-tiers/approvals', [SalaryTierController::class, 'indexApprovals']);
    Route::get('/salary-tiers/audit', [SalaryTierController::class, 'auditTiers']);
    Route::get('/salary-tiers/{salary_tier}', [SalaryTierController::class, 'show']);
    Route::get('/salary-tiers/{salary_tier}/preview-slip', [SalaryTierController::class, 'previewSlip']);
    Route::get('/salary-tiers/{salary_tier}/history', [SalaryTierController::class, 'indexHistory']);

    // Komponen Gaji
    Route::get('/komponen-gaji', [KomponenGajiController::class, 'index']);
    Route::get('/komponen-gaji/{komponen_gaji}', [KomponenGajiController::class, 'show']);

    // Income Components (Komponen Penghasilan)
    Route::get('/income-components', [IncomeComponentController::class, 'index']);
    Route::get('/income-components/{income_component}', [IncomeComponentController::class, 'show']);

    // Deduction Components (Komponen Potongan)
    Route::get('/deduction-components', [DeductionComponentController::class, 'index']);
    Route::get('/deduction-components/{deduction_component}', [DeductionComponentController::class, 'show']);

    // Payroll Formulas
    Route::get('/payroll-formulas', [PayrollFormulaController::class, 'index']);
    Route::get('/payroll-formulas/{payroll_formula}', [PayrollFormulaController::class, 'show']);
    Route::post('/payroll-formulas/simulate', [PayrollFormulaController::class, 'simulate']);

    // Salary Increase Settings
    Route::get('/salary-increase-settings', [SalaryIncreaseSettingController::class, 'index']);
    Route::get('/salary-increase-settings/{salary_increase_setting}', [SalaryIncreaseSettingController::class, 'show']);

    // Salary Planning
    Route::get('/salary-planning', [SalaryPlanningController::class, 'index']);

    // Grade Dashboard
    Route::get('/dashboard-grade', [GradeDashboardController::class, 'index']);

    // Mapping Grade - Jabatan & Benefit Pegawai (read)
    Route::get('/mapping-grade-jabatan', [MappingGradeJabatanController::class, 'index']);
    Route::get('/mapping-grade-jabatan/{mapping_grade_jabatan}', [MappingGradeJabatanController::class, 'show']);
    Route::get('/benefit-pegawai', [BenefitPegawaiController::class, 'index']);
    Route::get('/benefit-pegawai/{benefit_pegawai}', [BenefitPegawaiController::class, 'show']);

    // Grade reference data (read)
    Route::get('/grade-refs/scale', [GradeReferenceController::class, 'indexScale']);
    Route::get('/grade-refs/scale/export', [GradeReferenceController::class, 'exportScale']);
    Route::get('/grade-refs/scale/approvals', [GradeReferenceController::class, 'indexApprovals']);
    Route::get('/grade-refs/scale/audit', [GradeReferenceController::class, 'auditScale']);
    Route::get('/grade-refs/scale/{grade_scale_ref}/history', [GradeReferenceController::class, 'getScaleHistory']);
    Route::get('/grade-refs/position-allowances', [GradeReferenceController::class, 'indexPositionAllowances']);
    Route::get('/grade-refs/tunj-pendidikan', [GradeReferenceController::class, 'indexTunjPendidikan']);
    Route::get('/grade-refs/tunj-masakerja', [GradeReferenceController::class, 'indexTunjMasakerja']);

    Route::get('/salary-groups', [SalaryGroupController::class, 'index']);
    Route::get('/salary-groups/{salary_group}', [SalaryGroupController::class, 'show']);

    Route::get('/pph21', [PPH21Controller::class, 'index']);
    Route::get('/pph21/ter', [PPH21Controller::class, 'terIndex']);
    Route::post('/pph21/ter/calculate', [PPH21Controller::class, 'terCalculate']);
    Route::get('/pph21/explain', [PPH21Controller::class, 'explain']);
    Route::get('/pph21/auto-fill', [PPH21Controller::class, 'autoFill']);
    Route::get('/pph21/{pph21}', [PPH21Controller::class, 'show']);
    Route::get('/pph21/{pph21}/histories', [PPH21Controller::class, 'histories']);

    Route::get('/thr', [ThrController::class, 'index']);
    Route::get('/thr/settings', [ThrController::class, 'settings']);
    Route::get('/thr/{thr}/slip', [ThrController::class, 'slip']);
    Route::get('/thr/{thr}', [ThrController::class, 'show']);

    Route::get('/pph21-component-mappings', [PPH21ComponentMappingController::class, 'index']);
    Route::get('/pph21-component-mappings/auto-fill-preview', [PPH21ComponentMappingController::class, 'autoFillPreview']);

    Route::get('/bpjs/calculate-preview', [BpjsController::class, 'calculate']);
    Route::get('/bpjs', [BpjsController::class, 'index']);
    Route::get('/bpjs/{bpjs}', [BpjsController::class, 'show']);

    // BPJS Settings — explicit routes BEFORE parameterized
    Route::get('/bpjs-settings', [BpjsSettingController::class, 'index']);
    Route::get('/bpjs-settings/pending', [BpjsSettingController::class, 'pendingChanges']);
    Route::get('/bpjs-settings/approval-history', [BpjsSettingController::class, 'approvalHistory']);
    Route::get('/bpjs-settings/audit/log', [BpjsSettingController::class, 'auditLog']);
    Route::get('/bpjs-settings/{bpjsSetting}', [BpjsSettingController::class, 'show']);

    // Overtime Settings — explicit routes BEFORE parameterized
    Route::get('/overtime-settings', [OvertimeSettingController::class, 'index']);
    Route::get('/overtime-settings/pending', [OvertimeSettingController::class, 'pendingChanges']);
    Route::get('/overtime-settings/approval-history', [OvertimeSettingController::class, 'approvalHistory']);
    Route::get('/overtime-settings/audit/log', [OvertimeSettingController::class, 'auditLog']);
    Route::get('/overtime-settings/{overtimeSetting}', [OvertimeSettingController::class, 'show']);

    // Absensi & Insentif Settings — explicit routes BEFORE parameterized
    Route::get('/absensi-insentif-settings', [AbsensiInsentifSettingController::class, 'index']);
    Route::get('/absensi-insentif-settings/pending', [AbsensiInsentifSettingController::class, 'pendingChanges']);
    Route::get('/absensi-insentif-settings/approval-history', [AbsensiInsentifSettingController::class, 'approvalHistory']);
    Route::get('/absensi-insentif-settings/audit/log', [AbsensiInsentifSettingController::class, 'auditLog']);
    Route::get('/absensi-insentif-settings/{absensiInsentifSetting}', [AbsensiInsentifSettingController::class, 'show']);

    // Insentif Deposito Settings — explicit routes BEFORE parameterized
    Route::get('/insentif-deposito-settings', [InsentifDepositoSettingController::class, 'index']);
    Route::get('/insentif-deposito-settings/pending', [InsentifDepositoSettingController::class, 'pendingChanges']);
    Route::get('/insentif-deposito-settings/approval-history', [InsentifDepositoSettingController::class, 'approvalHistory']);
    Route::get('/insentif-deposito-settings/audit/log', [InsentifDepositoSettingController::class, 'auditLog']);
    Route::get('/insentif-deposito-settings/{insentifDepositoSetting}', [InsentifDepositoSettingController::class, 'show']);

    Route::get('/attendances', [AttendanceController::class, 'index']);
    Route::get('/attendances/monthly/{employee_id}/{periode}', [AttendanceController::class, 'calculateMonthlyAllowance']);
    Route::get('/attendances/{attendance}', [AttendanceController::class, 'show']);

    Route::get('/monthly-attendances', [MonthlyAttendanceController::class, 'index']);
    Route::get('/monthly-attendances/{monthly_attendance}', [MonthlyAttendanceController::class, 'show']);

    Route::get('/incentives', [IncentiveController::class, 'index']);
    Route::get('/incentives/{incentive}', [IncentiveController::class, 'show']);

    Route::get('/overtimes', [OvertimeController::class, 'index']);
    Route::get('/overtimes/{overtime}', [OvertimeController::class, 'show']);

    Route::get('/productivity-incentives', [ProductivityIncentiveController::class, 'index']);
    Route::get('/productivity-incentives/{productivity_incentive}', [ProductivityIncentiveController::class, 'show']);

    Route::get('/payrolls', [PayrollController::class, 'index']);
    Route::get('/payrolls/slip', [PayrollController::class, 'slip']);
    Route::get('/payrolls/{payroll}', [PayrollController::class, 'show']);

    Route::get('/loans', [LoanController::class, 'index']);
    Route::get('/loans/sisa-limit/{employee_id}', [LoanController::class, 'sisaLimit']);
    Route::get('/loans/{loan}', [LoanController::class, 'show']);

});

// 2FA verify with pending token
Route::middleware(['auth:sanctum','throttle:2fa'])->group(function () {
    Route::post('/2fa/verify', [AuthController::class, 'twoFactorVerify']);
});

// PDF slip gaji - accessible by all authenticated users (security checked in controller)
Route::middleware(['auth:sanctum','active','idle','absolute'])->group(function () {
    Route::get('/payrolls/slip/pdf', [PayrollController::class, 'slipPdf']);
    Route::get('/payrolls/slip/pdf-with-names', [PayrollController::class, 'slipPdfWithNames']);
});

// Verification endpoint - public (anyone with UUID can verify)
Route::get('/payrolls/slip/verify', [PayrollController::class, 'verifySlip']);

Route::middleware(['auth:sanctum','active','idle','absolute', 'role:super_administrator,hrd,sdi,accounting,finance,it_administrator'])->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/employees/upload-foto', [EmployeeController::class, 'uploadFoto']);
    Route::post('/employees', [EmployeeController::class, 'store']);
    Route::put('/employees/{employee}', [EmployeeController::class, 'update']);
    Route::put('/employees/{employee}/settings', [EmployeeController::class, 'updateSettings']);
    Route::delete('/employees/{employee}', [EmployeeController::class, 'destroy']);

    Route::post('/salary-groups', [SalaryGroupController::class, 'store']);
    Route::put('/salary-groups/{salary_group}', [SalaryGroupController::class, 'update']);
    Route::delete('/salary-groups/{salary_group}', [SalaryGroupController::class, 'destroy']);
    Route::post('/salary-groups/calculate-all/{periode}', [SalaryGroupController::class, 'calculateAll']);
    Route::post('/salary-groups/generate-next-period', [SalaryGroupController::class, 'generateNextPeriod']);

    Route::post('/pph21', [PPH21Controller::class, 'store']);
    Route::put('/pph21/{pph21}', [PPH21Controller::class, 'update']);
    Route::delete('/pph21/{pph21}', [PPH21Controller::class, 'destroy']);
    Route::post('/pph21/generate-next-period', [PPH21Controller::class, 'generateNextPeriod']);

    Route::post('/thr', [ThrController::class, 'store']);
    Route::put('/thr/{thr}', [ThrController::class, 'update']);
    Route::delete('/thr/{thr}', [ThrController::class, 'destroy']);
    Route::post('/thr/generate-next-period', [ThrController::class, 'generateNextPeriod']);
    Route::post('/thr/settings', [ThrController::class, 'saveSettings']);
    Route::post('/thr/calculate', [ThrController::class, 'calculate']);
    Route::post('/thr/preview', [ThrController::class, 'preview']);

    Route::post('/pph21-component-mappings', [PPH21ComponentMappingController::class, 'store']);
    Route::delete('/pph21-component-mappings/{mapping}', [PPH21ComponentMappingController::class, 'destroy']);
    Route::put('/pph21-component-mappings/bulk', [PPH21ComponentMappingController::class, 'updateBulk']);

    Route::post('/bpjs', [BpjsController::class, 'store']);
    Route::put('/bpjs/{bpjs}', [BpjsController::class, 'update']);
    Route::delete('/bpjs/{bpjs}', [BpjsController::class, 'destroy']);
    Route::post('/bpjs/generate-next-period', [BpjsController::class, 'generateNextPeriod']);
    Route::post('/bpjs/calculate-all', [BpjsController::class, 'calculateAll']);

    Route::put('/bpjs-settings/{bpjsSetting}', [BpjsSettingController::class, 'update']);
    Route::post('/bpjs-settings/bulk', [BpjsSettingController::class, 'updateBulk']);
    Route::post('/bpjs-settings/{id}/approval', [BpjsSettingController::class, 'processApproval']);

    Route::put('/overtime-settings/{overtimeSetting}', [OvertimeSettingController::class, 'update']);
    Route::post('/overtime-settings/{id}/approval', [OvertimeSettingController::class, 'processApproval']);

    Route::put('/absensi-insentif-settings/{absensiInsentifSetting}', [AbsensiInsentifSettingController::class, 'update']);
    Route::post('/absensi-insentif-settings/{id}/approval', [AbsensiInsentifSettingController::class, 'processApproval']);

    Route::put('/insentif-deposito-settings/{insentifDepositoSetting}', [InsentifDepositoSettingController::class, 'update']);
    Route::post('/insentif-deposito-settings/{id}/approval', [InsentifDepositoSettingController::class, 'processApproval']);

    Route::post('/attendances', [AttendanceController::class, 'store']);
    Route::put('/attendances/{attendance}', [AttendanceController::class, 'update']);
    Route::delete('/attendances/{attendance}', [AttendanceController::class, 'destroy']);
    Route::post('/attendances/bulk', [AttendanceController::class, 'bulkStore']);
    Route::post('/attendances/import', [AttendanceController::class, 'importFromFingerprint']);

    Route::post('/monthly-attendances', [MonthlyAttendanceController::class, 'store']);
    Route::put('/monthly-attendances/{monthly_attendance}', [MonthlyAttendanceController::class, 'update']);
    Route::delete('/monthly-attendances/{monthly_attendance}', [MonthlyAttendanceController::class, 'destroy']);
    Route::post('/monthly-attendances/generate-next-period', [MonthlyAttendanceController::class, 'generateNextPeriod']);

    Route::post('/incentives', [IncentiveController::class, 'store']);
    Route::put('/incentives/{incentive}', [IncentiveController::class, 'update']);
    Route::delete('/incentives/{incentive}', [IncentiveController::class, 'destroy']);

    Route::post('/overtimes', [OvertimeController::class, 'store']);
    Route::put('/overtimes/{overtime}', [OvertimeController::class, 'update']);
    Route::delete('/overtimes/{overtime}', [OvertimeController::class, 'destroy']);

    Route::post('/productivity-incentives', [ProductivityIncentiveController::class, 'store']);
    Route::put('/productivity-incentives/{productivity_incentive}', [ProductivityIncentiveController::class, 'update']);
    Route::delete('/productivity-incentives/{productivity_incentive}', [ProductivityIncentiveController::class, 'destroy']);

    Route::post('/payrolls', [PayrollController::class, 'store']);
    Route::put('/payrolls/{payroll}', [PayrollController::class, 'update'])->middleware('geo-fence');
    Route::delete('/payrolls/{payroll}', [PayrollController::class, 'destroy'])->middleware('geo-fence');
    Route::post('/payrolls/generate', [PayrollController::class, 'generate'])->middleware('geo-fence');
    Route::post('/payrolls/generate-all', [PayrollController::class, 'generateAll'])->middleware('geo-fence');
    Route::post('/payrolls/publish-all', [PayrollController::class, 'publishAll'])->middleware('geo-fence');
    Route::post('/payrolls/sync-status', [PayrollController::class, 'syncStatus']);

    Route::post('/loans', [LoanController::class, 'store']);
    Route::put('/loans/{loan}', [LoanController::class, 'update']);
    Route::delete('/loans/{loan}', [LoanController::class, 'destroy']);

    Route::apiResource('/positions', PositionController::class)->except(['show']);
    Route::get('/positions/{position}', [PositionController::class, 'show']);

    Route::post('/salary-tiers', [SalaryTierController::class, 'store']);
    Route::put('/salary-tiers/{salary_tier}', [SalaryTierController::class, 'update']);
    Route::delete('/salary-tiers/{salary_tier}', [SalaryTierController::class, 'destroy']);
    Route::post('/salary-tiers/{salary_tier}/save-version', [SalaryTierController::class, 'saveVersion']);
    Route::post('/salary-tiers/approval/{id}', [SalaryTierController::class, 'processApproval']);

    // Grade reference data (write)
    Route::post('/grade-refs/scale', [GradeReferenceController::class, 'storeScale']);
    Route::post('/grade-refs/scale/copy', [GradeReferenceController::class, 'copyScale']);
    Route::post('/grade-refs/scale/import', [GradeReferenceController::class, 'importScale']);
    Route::post('/grade-refs/scale/approval/{id}', [GradeReferenceController::class, 'processApproval']);
    Route::put('/grade-refs/scale/{grade_scale_ref}', [GradeReferenceController::class, 'updateScale']);
    Route::delete('/grade-refs/scale/{grade_scale_ref}', [GradeReferenceController::class, 'destroyScale']);
    Route::post('/grade-refs/position-allowances', [GradeReferenceController::class, 'storePositionAllowance']);
    Route::put('/grade-refs/position-allowances/{position_allowance}', [GradeReferenceController::class, 'updatePositionAllowance']);
    Route::delete('/grade-refs/position-allowances/{position_allowance}', [GradeReferenceController::class, 'destroyPositionAllowance']);
    Route::post('/grade-refs/tunj-pendidikan', [GradeReferenceController::class, 'storeTunjPendidikan']);
    Route::put('/grade-refs/tunj-pendidikan/{tunj_pendidikan_ref}', [GradeReferenceController::class, 'updateTunjPendidikan']);
    Route::delete('/grade-refs/tunj-pendidikan/{tunj_pendidikan_ref}', [GradeReferenceController::class, 'destroyTunjPendidikan']);
    Route::post('/grade-refs/tunj-masakerja', [GradeReferenceController::class, 'storeTunjMasakerja']);
    Route::put('/grade-refs/tunj-masakerja/{tunj_masakerja_ref}', [GradeReferenceController::class, 'updateTunjMasakerja']);
    Route::delete('/grade-refs/tunj-masakerja/{tunj_masakerja_ref}', [GradeReferenceController::class, 'destroyTunjMasakerja']);

    // Komponen Gaji (write)
    Route::post('/komponen-gaji', [KomponenGajiController::class, 'store']);
    Route::put('/komponen-gaji/{komponen_gaji}', [KomponenGajiController::class, 'update']);
    Route::patch('/komponen-gaji/{komponen_gaji}/toggle-active', [KomponenGajiController::class, 'toggleActive']);
    Route::delete('/komponen-gaji/{komponen_gaji}', [KomponenGajiController::class, 'destroy']);

    // Income Components (write)
    Route::post('/income-components', [IncomeComponentController::class, 'store']);
    Route::put('/income-components/{income_component}', [IncomeComponentController::class, 'update']);
    Route::patch('/income-components/{income_component}/toggle-active', [IncomeComponentController::class, 'toggleActive']);
    Route::delete('/income-components/{income_component}', [IncomeComponentController::class, 'destroy']);

    // Deduction Components (write)
    Route::post('/deduction-components', [DeductionComponentController::class, 'store']);
    Route::put('/deduction-components/{deduction_component}', [DeductionComponentController::class, 'update']);
    Route::patch('/deduction-components/{deduction_component}/toggle-active', [DeductionComponentController::class, 'toggleActive']);
    Route::delete('/deduction-components/{deduction_component}', [DeductionComponentController::class, 'destroy']);

    // Payroll Formulas (write)
    Route::post('/payroll-formulas', [PayrollFormulaController::class, 'store']);
    Route::put('/payroll-formulas/{payroll_formula}', [PayrollFormulaController::class, 'update']);
    Route::patch('/payroll-formulas/{payroll_formula}/toggle-active', [PayrollFormulaController::class, 'toggleActive']);
    Route::delete('/payroll-formulas/{payroll_formula}', [PayrollFormulaController::class, 'destroy']);

    // Salary Increase Settings (write)
    Route::post('/salary-increase-settings', [SalaryIncreaseSettingController::class, 'store']);
    Route::put('/salary-increase-settings/{salary_increase_setting}', [SalaryIncreaseSettingController::class, 'update']);
    Route::patch('/salary-increase-settings/{salary_increase_setting}/toggle-active', [SalaryIncreaseSettingController::class, 'toggleActive']);
    Route::delete('/salary-increase-settings/{salary_increase_setting}', [SalaryIncreaseSettingController::class, 'destroy']);

    // Mapping Grade - Jabatan (write)
    Route::post('/mapping-grade-jabatan', [MappingGradeJabatanController::class, 'store']);
    Route::put('/mapping-grade-jabatan/{mapping_grade_jabatan}', [MappingGradeJabatanController::class, 'update']);
    Route::patch('/mapping-grade-jabatan/{mapping_grade_jabatan}/toggle-active', [MappingGradeJabatanController::class, 'toggleActive']);
    Route::delete('/mapping-grade-jabatan/{mapping_grade_jabatan}', [MappingGradeJabatanController::class, 'destroy']);

    // Benefit Pegawai (write)
    Route::post('/benefit-pegawai', [BenefitPegawaiController::class, 'store']);
    Route::put('/benefit-pegawai/{benefit_pegawai}', [BenefitPegawaiController::class, 'update']);
    Route::patch('/benefit-pegawai/{benefit_pegawai}/toggle-active', [BenefitPegawaiController::class, 'toggleActive']);
    Route::delete('/benefit-pegawai/{benefit_pegawai}', [BenefitPegawaiController::class, 'destroy']);

    // Riwayat pegawai - write routes (admin only)
    Route::post("/employees/{employee}/riwayat/{type}", [EmployeeRiwayatController::class, 'store'])->whereIn('type', ['jabatan','grade','gaji','pendidikan','pelatihan','sertifikasi','organisasi','penghargaan','prestasi','promosi','mutasi','sp','disiplin','penilaian','kontrak','mcu']);
    Route::put("/employees/{employee}/riwayat/{type}/{id}", [EmployeeRiwayatController::class, 'update'])->whereIn('type', ['jabatan','grade','gaji','pendidikan','pelatihan','sertifikasi','organisasi','penghargaan','prestasi','promosi','mutasi','sp','disiplin','penilaian','kontrak','mcu']);
    Route::delete("/employees/{employee}/riwayat/{type}/{id}", [EmployeeRiwayatController::class, 'destroy'])->whereIn('type', ['jabatan','grade','gaji','pendidikan','pelatihan','sertifikasi','organisasi','penghargaan','prestasi','promosi','mutasi','sp','disiplin','penilaian','kontrak','mcu']);
});

Route::middleware(['auth:sanctum','active','idle','absolute', 'role:super_administrator,direktur_utama,direktur_operasional,direktur_bisnis,kepala_divisi,kepala_cabang,supervisor'])->group(function () {
    Route::post('/approval/verify', [ApprovalController::class, 'verify'])->middleware('geo-fence');
});

Route::middleware(['auth:sanctum','active','idle','absolute', 'role:super_administrator,direktur_utama,direktur_operasional,direktur_bisnis'])->group(function () {
    Route::post('/approval/approve', [ApprovalController::class, 'approve'])->middleware('geo-fence');
    Route::post('/approval/pay', [ApprovalController::class, 'pay'])->middleware('geo-fence');
});

Route::middleware(['auth:sanctum', 'role:super_administrator,it_administrator'])->group(function () {
    Route::get('/landing-content/admin', [LandingContentController::class, 'index']);
    Route::put('/landing-content', [LandingContentController::class, 'update']);
    Route::post('/settings/upload', [SettingsController::class, 'upload']);
    Route::put('/settings', [SettingsController::class, 'update']);
});

Route::middleware(['auth:sanctum','active', 'role:super_administrator,it_administrator'])->group(function () {
    Route::post('/admin/users/{id}/unlock', [AuthController::class, 'unlock']);
});

Route::middleware(['auth:sanctum','active', 'role:super_administrator'])->group(function () {
    Route::get('/users', [UserManagementController::class, 'index']);

    Route::get('/audit-logs', [AuditLogController::class, 'index']);
    Route::get('/audit-logs/verify-chain', [AuditLogController::class, 'verifyChain']);
    Route::get('/audit-logs/{auditLog}', [AuditLogController::class, 'show']);
});
