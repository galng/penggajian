<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AbsensiInsentifSetting;
use App\Models\Attendance;
use App\Models\Employee;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

use App\Http\Controllers\Api\Traits\ScopesPegawaiData;
use App\Services\SalaryCompletenessService;

class AttendanceController extends Controller
{
    use ScopesPegawaiData;
    public function index(Request $request): JsonResponse
    {
        $query = Attendance::query()->with('employee');

        if ($employeeId = $request->employee_id) {
            $query->where('employee_id', $employeeId);
        }

        if ($periode = $request->periode) {
            [$year, $month] = explode('-', $periode);
            $query->whereYear('tanggal', $year)
                  ->whereMonth('tanggal', $month);
        }

        if ($status = $request->status) {
            $query->where('status', $status);
        }

        $data = $query->paginate($request->per_page ?? 10);

        return response()->json([
            'success' => true,
            'data' => $data,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'employee_id' => 'required|exists:employees,id',
            'tanggal' => 'required|date',
            'check_in' => 'nullable|date_format:H:i:s',
            'check_out' => 'nullable|date_format:H:i:s',
            'status' => 'required|string|max:50',
            'is_meal_allowance' => 'nullable|boolean',
            'meal_allowance_amount' => 'nullable|numeric|min:0',
            'transport_allowance' => 'nullable|numeric|min:0',
            'keterangan' => 'nullable|string',
        ]);

        $validated['is_meal_allowance'] = $validated['is_meal_allowance'] ?? true;
        $validated['meal_allowance_amount'] = $validated['meal_allowance_amount'] ?? 0;
        $validated['transport_allowance'] = $validated['transport_allowance'] ?? 0;

        $periode = date('Y-m', strtotime($validated['tanggal']));
        SalaryCompletenessService::assertSalaryGroup((int) $validated['employee_id'], $periode, 'Absensi + Insentif');

        $attendance = Attendance::create($validated);

        return response()->json([
            'success' => true,
            'data' => $attendance->load('employee'),
        ], 201);
    }

    public function show(Request $request, Attendance $attendance): JsonResponse
    {
        $this->denyIfNotOwnData($request, $attendance);
        return response()->json([
            'success' => true,
            'data' => $attendance->load('employee'),
        ]);
    }

    public function update(Request $request, Attendance $attendance): JsonResponse
    {
        $validated = $request->validate([
            'employee_id' => 'required|exists:employees,id',
            'tanggal' => 'required|date',
            'check_in' => 'nullable|date_format:H:i:s',
            'check_out' => 'nullable|date_format:H:i:s',
            'status' => 'required|string|max:50',
            'is_meal_allowance' => 'nullable|boolean',
            'meal_allowance_amount' => 'nullable|numeric|min:0',
            'transport_allowance' => 'nullable|numeric|min:0',
            'keterangan' => 'nullable|string',
        ]);

        $validated['is_meal_allowance'] = $validated['is_meal_allowance'] ?? true;
        $validated['meal_allowance_amount'] = $validated['meal_allowance_amount'] ?? 0;
        $validated['transport_allowance'] = $validated['transport_allowance'] ?? 0;

        $periode = date('Y-m', strtotime($validated['tanggal']));
        SalaryCompletenessService::assertSalaryGroup((int) $validated['employee_id'], $periode, 'Absensi + Insentif');

        $attendance->update($validated);

        return response()->json([
            'success' => true,
            'data' => $attendance->load('employee'),
        ]);
    }

    public function destroy(Attendance $attendance): JsonResponse
    {
        $attendance->delete();

        return response()->json([
            'success' => true,
            'message' => 'Attendance deleted successfully.',
        ]);
    }

    public function bulkStore(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'records' => 'required|array',
            'records.*.employee_id' => 'required|exists:employees,id',
            'records.*.tanggal' => 'required|date',
            'records.*.check_in' => 'nullable|date_format:H:i:s',
            'records.*.check_out' => 'nullable|date_format:H:i:s',
            'records.*.status' => 'required|string|max:50',
            'records.*.keterangan' => 'nullable|string',
        ]);

        $records = [];
        foreach ($validated['records'] as $record) {
            $periode = date('Y-m', strtotime($record['tanggal']));
            SalaryCompletenessService::assertSalaryGroup((int) $record['employee_id'], $periode, 'Absensi + Insentif');
            $records[] = Attendance::create($record);
        }

        return response()->json([
            'success' => true,
            'data' => $records,
        ], 201);
    }

    public function importFromFingerprint(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'records' => 'required|array|max:5000',
            'records.*.nik' => 'required|string',
            'records.*.tanggal' => 'required|date',
            'records.*.check_in' => 'nullable|date_format:H:i',
            'records.*.check_out' => 'nullable|date_format:H:i',
        ]);

        $config = AbsensiInsentifSetting::values();
        $tunjMakan = $config['tunjangan_makan_per_hari'];
        $transport = $config['transport_per_hari'];
        [$lateHour, $lateMinute] = array_pad(explode(':', $config['batas_terlambat']), 2, '30');

        $employees = Employee::whereIn('nik', array_column($validated['records'], 'nik'))->get()->keyBy('nik');

        $created = 0;
        $skipped = 0;
        $errors = [];

        foreach ($validated['records'] as $i => $record) {
            $employee = $employees->get($record['nik']);

            if (!$employee) {
                $errors[] = "Baris ke-" . ($i + 1) . ": NIK {$record['nik']} tidak ditemukan";
                $skipped++;
                continue;
            }

            $checkIn = $record['check_in'] ?? null;
            $checkOut = $record['check_out'] ?? null;

            if (!$checkIn && !$checkOut) {
                $skipped++;
                continue;
            }

            $status = 'hadir';
            if ($checkIn) {
                $batasTerlambat = Carbon::createFromTime((int) $lateHour, (int) $lateMinute, 0);
                $jamCheckIn = Carbon::createFromFormat('H:i', $checkIn);
                if ($jamCheckIn->greaterThan($batasTerlambat)) {
                    $status = 'terlambat';
                }
            }

            $keterangan = '';
            if ($checkIn) $keterangan .= "Check-in: {$checkIn}";
            if ($checkOut) $keterangan .= ($keterangan ? ', ' : '') . "Check-out: {$checkOut}";
            if (!$keterangan) $keterangan = 'Impor fingerprint';

            try {
                Attendance::updateOrCreate(
                    ['employee_id' => $employee->id, 'tanggal' => $record['tanggal']],
                    [
                        'check_in' => $checkIn ? $checkIn . ':00' : null,
                        'check_out' => $checkOut ? $checkOut . ':00' : null,
                        'status' => $status,
                        'keterangan' => $keterangan,
                        'is_meal_allowance' => $status === 'hadir' || $status === 'terlambat',
                        'meal_allowance_amount' => $status === 'hadir' ? $tunjMakan : ($status === 'terlambat' ? $tunjMakan * 0.5 : 0),
                        'transport_allowance' => $status === 'hadir' ? $transport : ($status === 'terlambat' ? $transport : 0),
                    ]
                );
                $created++;
            } catch (\Exception $e) {
                $errors[] = "Baris ke-" . ($i + 1) . ": " . $e->getMessage();
                $skipped++;
            }
        }

        return response()->json([
            'success' => true,
            'data' => [
                'created' => $created,
                'skipped' => $skipped,
                'errors' => $errors,
            ],
            'message' => "Berhasil mengimpor {$created} data absensi" . ($skipped > 0 ? ", {$skipped} dilewati" : ''),
        ]);
    }

    public function calculateMonthlyAllowance(string $employeeId, string $periode): JsonResponse
    {
        [$year, $month] = explode('-', $periode);

        $attendances = Attendance::where('employee_id', $employeeId)
            ->whereYear('tanggal', $year)
            ->whereMonth('tanggal', $month)
            ->get();

        $totalHariKerja = $attendances->count();

        $configVal = AbsensiInsentifSetting::values();
        $tunjMakan = $configVal['tunjangan_makan_per_hari'];
        $transport = $configVal['transport_per_hari'];

        $config = [
            'hadir' => ['meal' => $tunjMakan, 'transport' => $transport],
            'sakit' => ['meal' => 0, 'transport' => 0],
            'cuti' => ['meal' => 0, 'transport' => 0],
            'ijin' => ['meal' => 0, 'transport' => 0],
            'dinas' => ['meal' => $tunjMakan, 'transport' => $transport * 2],
            'alpha' => ['meal' => 0, 'transport' => 0],
            'terlambat' => ['meal' => $tunjMakan * 0.5, 'transport' => $transport],
        ];

        $totalTunjanganMakan = 0;
        $totalTransport = 0;

        foreach ($attendances as $a) {
            $status = $a->status ?? 'hadir';
            $rates = $config[$status] ?? $config['hadir'];

            if ($a->is_meal_allowance) {
                $totalTunjanganMakan += $a->meal_allowance_amount > 0
                    ? $a->meal_allowance_amount
                    : $rates['meal'];
            }
            $totalTransport += $a->transport_allowance > 0
                ? $a->transport_allowance
                : $rates['transport'];
        }

        return response()->json([
            'success' => true,
            'data' => [
                'employee_id' => (int) $employeeId,
                'periode' => $periode,
                'total_hari_kerja' => $totalHariKerja,
                'total_hadir' => $attendances->where('status', 'hadir')->count(),
                'total_sakit' => $attendances->where('status', 'sakit')->count(),
                'total_cuti' => $attendances->where('status', 'cuti')->count(),
                'total_ijin' => $attendances->where('status', 'ijin')->count(),
                'total_dinas' => $attendances->where('status', 'dinas')->count(),
                'total_alpha' => $attendances->where('status', 'alpha')->count(),
                'total_terlambat' => $attendances->where('status', 'terlambat')->count(),
                'tunjangan_makan_per_hari' => $tunjMakan,
                'transport_per_hari' => $transport,
                'total_tunjangan_makan' => $totalTunjanganMakan,
                'total_transport' => $totalTransport,
            ],
        ]);
    }
}
